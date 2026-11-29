type Buffer = Uint8Array;

export interface PermissionBinding {
  has(scope: string, reference?: string | Buffer | null): boolean;
  hasFast(scope: string, reference?: string | Buffer): -1 | 0 | 1;
  drop(scope: string, reference?: string | Buffer | null): void;
}
