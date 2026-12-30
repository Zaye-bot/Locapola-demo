// Supabase Edge Function: scan-upload
// Deploy: supabase functions deploy scan-upload
// Requires: VIRUSTOTAL_API_KEY secret in Supabase dashboard
//
// Usage from client:
//   const formData = new FormData();
//   formData.append('file', file);
//   formData.append('productId', productId);
//   formData.append('variantId', variantId || '');
//   const { data, error } = await supabase.functions.invoke('scan-upload', { body: formData });

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const virusTotalKey = Deno.env.get('VIRUSTOTAL_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify admin
    const { data: adminRow } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('user_id', user.id)
      .single();

    if (!adminRow || !adminRow.is_active || !['owner', 'admin'].includes(adminRow.role)) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const productId = formData.get('productId') as string;
    const variantId = formData.get('variantId') as string | null;

    if (!file || !productId) {
      return new Response(JSON.stringify({ error: 'Missing file or productId' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return new Response(JSON.stringify({ error: 'Invalid file type' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (file.size > MAX_BYTES) {
      return new Response(JSON.stringify({ error: 'File too large (max 5MB)' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Virus scan (if API key is configured)
    if (virusTotalKey) {
      const fileBuffer = await file.arrayBuffer();
      const formDataVT = new FormData();
      formDataVT.append('file', new Blob([fileBuffer]), file.name);

      const vtResponse = await fetch('https://www.virustotal.com/api/v3/files', {
        method: 'POST',
        headers: { 'x-apikey': virusTotalKey },
        body: formDataVT,
      });

      if (vtResponse.ok) {
        const vtData = await vtResponse.json();
        const analysisId = vtData.data?.id;
        if (analysisId) {
          // Poll for result (simple, max 10s)
          for (let i = 0; i < 5; i++) {
            await new Promise((r) => setTimeout(r, 2000));
            const resultRes = await fetch(
              `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
              { headers: { 'x-apikey': virusTotalKey } }
            );
            if (resultRes.ok) {
              const resultData = await resultRes.json();
              const stats = resultData.data?.attributes?.stats;
              if (stats && (stats.malicious > 0 || stats.suspicious > 0)) {
                return new Response(
                  JSON.stringify({ error: 'File flagged as malicious by virus scan' }),
                  { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
              }
              if (stats && stats.undetected + stats.harmless > 0) break;
            }
          }
        }
      }
    }

    // Upload to storage
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `${productId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const fileBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from('catalog-images')
      .upload(objectPath, fileBuffer, { contentType: file.type, upsert: false });

    if (uploadError) {
      return new Response(JSON.stringify({ error: uploadError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: publicUrlData } = supabase.storage
      .from('catalog-images')
      .getPublicUrl(objectPath);

    // Save to product_images
    const existing = await supabase
      .from('product_images')
      .select('sort_order')
      .eq('product_id', productId)
      .order('sort_order', { ascending: false })
      .limit(1);

    const nextSort = existing.data?.[0]?.sort_order != null
      ? existing.data[0].sort_order + 1
      : 0;

    const { data: imageRow, error: insertError } = await supabase
      .from('product_images')
      .insert({
        product_id: productId,
        variant_id: variantId || null,
        storage_key: publicUrlData.publicUrl,
        alt_text: '',
        sort_order: nextSort,
        is_primary: nextSort === 0,
      })
      .select()
      .single();

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ image: imageRow }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
