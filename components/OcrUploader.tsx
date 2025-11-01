"use client";

import { useRef } from "react";

type ReadyImage = {
  file: File;
  previewUrl: string;
  source: "camera" | "upload" | "file";
};

type OcrUploaderProps = {
  onImageReady: (img: ReadyImage) => void;
};

export default function OcrUploader({ onImageReady }: OcrUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const previewUrl = URL.createObjectURL(file);
    onImageReady({
      file,
      previewUrl,
      source: "file",
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={onChange}
          className="block w-full text-sm text-zinc-700 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
        />
      </div>
    </div>
  );
}