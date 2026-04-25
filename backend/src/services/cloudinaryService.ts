import { cloudinary } from '../config/cloudinary';
import { Readable } from 'stream';
import { UploadApiResponse } from 'cloudinary';

export async function uploadBuffer(
  buffer: Buffer,
  folder: string,
  resourceType: 'raw' | 'image' | 'video' | 'auto' = 'raw',
  filename?: string
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        use_filename: !!filename,
        public_id: filename ? filename.replace(/\.[^/.]+$/, '') : undefined,
      },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error('Cloudinary upload returned no result'));
        resolve(result);
      }
    );

    const readable = new Readable({ read() {} });
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
}

export async function deleteFile(publicId: string, resourceType: 'raw' | 'image' = 'raw'): Promise<void> {
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}
