-- Color the eight Poppy variant swatches using colors sampled from the supplied collage.
update public.products
set measurement_spec = jsonb_set(
  coalesce(measurement_spec, '{}'::jsonb),
  '{swatch_colors}',
  '{
    "Butter cream": "#FEEBA8",
    "Polka white": "#FDFDFD",
    "Gingham pinkbrown": "#AF8B80",
    "Oat": "#E3DAC5",
    "Mahogany": "#603A46",
    "Soft yellow (floral)": "#C5AA86",
    "Floral blue": "#90A6C7",
    "Polka brown": "#3F2B23"
  }'::jsonb,
  true
)
where slug = 'poppy-smock-top';
