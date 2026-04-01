const MAX_SIZE_BYTES = 1 * 1024 * 1024; // 1MB
const MAX_DIMENSION = 1920;

export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (file.size <= MAX_SIZE_BYTES) return file;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    
    img.onload = () => {
      URL.revokeObjectURL(url);
      
      let { width, height } = img;
      
      // Scale down if needed
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);

      // Try progressively lower quality
      const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
      const qualities = outputType === "image/jpeg" 
        ? [0.8, 0.6, 0.4, 0.3, 0.2] 
        : [undefined]; // PNG doesn't use quality

      const tryCompress = (idx: number) => {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Failed to compress image"));
              return;
            }
            if (blob.size <= MAX_SIZE_BYTES || idx >= qualities.length - 1) {
              const compressed = new File([blob], file.name, { type: outputType });
              resolve(compressed);
            } else {
              tryCompress(idx + 1);
            }
          },
          outputType,
          qualities[idx]
        );
      };

      tryCompress(0);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image"));
    };

    img.src = url;
  });
}

export function getFileCategory(type: string): "image" | "audio" | "video" | "file" {
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("video/")) return "video";
  return "file";
}

export function getMaxFileSize(category: "image" | "audio" | "video" | "file"): number {
  switch (category) {
    case "image": return 1 * 1024 * 1024;  // 1MB (after compression)
    case "audio": return 10 * 1024 * 1024; // 10MB
    case "video": return 25 * 1024 * 1024; // 25MB
    case "file":  return 10 * 1024 * 1024; // 10MB
  }
}

export const ACCEPTED_FILE_TYPES = "image/*,audio/*,video/*,.pdf,.doc,.docx,.txt,.zip";
