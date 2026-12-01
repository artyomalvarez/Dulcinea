export interface ImageStorage {
  upload(file: { readonly uri: string; readonly mimeType: string }): Promise<string>;
  delete(uri: string): Promise<void>;
}
