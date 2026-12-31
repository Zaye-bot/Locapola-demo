export class PermissionError extends Error {
  constructor(message = 'Anda tidak memiliki izin untuk aksi ini.') {
    super(message);
    this.name = 'PermissionError';
  }
}

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}
