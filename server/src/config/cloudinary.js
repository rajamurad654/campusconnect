import { v2 as cloudinary } from "cloudinary";

let configured = false;
function configure() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  configured = true;
}

export function uploadBuffer(buffer) {
  configure();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
                { asset_folder: "campusconnect", resource_type: "image" },
        (err, result) => (err ? reject(err) : resolve(result))
      )
      .end(buffer);
  });
}

export function deleteImages(publicIds) {
  configure();
  return Promise.allSettled(
    publicIds.map((id) => cloudinary.uploader.destroy(id))
  );
}
// URL se Cloudinary ka public_id nikaalna (delete ke liye)
export function publicIdFromUrl(url) {
  const m = String(url).match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+$/);
  return m ? m[1] : null;
}

export function deleteImagesByUrl(urls) {
  const ids = urls.map(publicIdFromUrl).filter(Boolean);
  if (!ids.length) return Promise.resolve([]);
  return deleteImages(ids);
}