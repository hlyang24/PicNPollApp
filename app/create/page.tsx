"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import OcrUploader from "@/components/OcrUploader";
import ImageCaptureUploader from "@/components/ImageCaptureUploader";
import { uploadImageToStorage } from "@/lib/uploadToSupabase";

type ReadyImage = {
  file: File;
  previewUrl: string;
  source: "camera" | "upload" | "file";
};

type ImageItem = {
  id: string;
  file: File;
  previewUrl: string;
  status: "pending" | "processing" | "done" | "error";
  ocrText: string;
  source: "camera" | "upload" | "file";
};

export default function CreatePollPage() {
  const [question, setQuestion] = useState("Pick your orders");
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [pollOptions, setPollOptions] = useState<string[]>([]);
  const [selectedOptionIndexes, setSelectedOptionIndexes] = useState<number[]>([]);
  const [ocrProcessing, setOcrProcessing] = useState(false);
  const router = useRouter();

  function parseMenuTextToOptions(text: string): string[] {
    if (!text) return [];
    return text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 1)
      .map((line) => line.replace(/^\d+[\).:-]?\s*/, ""))
      .map((line) => line.replace(/\s+\$?\d+(\.\d+)?$/, ""))
      .slice(0, 20);
  }

  const handleImageReady = (img: ReadyImage) => {
    console.log("handleImageReady called with:", img.source, img.file.name, img.file.size);
    
    const newImage: ImageItem = {
      id: crypto.randomUUID(),
      file: img.file,
      previewUrl: img.previewUrl,
      status: "pending",
      ocrText: "",
      source: img.source,
    };
    
    setImages(prev => [...prev, newImage]);
    setSelectedImageIds(prev => [...prev, newImage.id]);
  };

  const runOcrOnSelected = async () => {
    const selectedImages = images.filter(img => selectedImageIds.includes(img.id) && img.status === "pending");
    
    if (selectedImages.length === 0) return;
    
    setOcrProcessing(true);
    
    // Update status to processing for selected images
    setImages(prev => prev.map(img => 
      selectedImageIds.includes(img.id) && img.status === "pending" 
        ? { ...img, status: "processing" as const }
        : img
    ));

    const allExtractedText: string[] = [];

    for (const image of selectedImages) {
      try {
        console.log(`Processing OCR for image: ${image.id}`);
        
        const formData = new FormData();
        formData.append("file", image.file);

        const res = await fetch("/api/claude-clean-ocr", {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          const extractedText = data.text || "";
          
          setImages(prev => prev.map(img => 
            img.id === image.id 
              ? { ...img, status: "done" as const, ocrText: extractedText }
              : img
          ));
          
          if (extractedText) {
            allExtractedText.push(extractedText);
          }
        } else {
          console.error(`OCR failed for image ${image.id}`);
          setImages(prev => prev.map(img => 
            img.id === image.id 
              ? { ...img, status: "error" as const }
              : img
          ));
        }
      } catch (error) {
        console.error(`OCR error for image ${image.id}:`, error);
        setImages(prev => prev.map(img => 
          img.id === image.id 
            ? { ...img, status: "error" as const }
            : img
        ));
      }
    }

    // Combine all extracted text and parse into options
    const combinedText = allExtractedText.join("\n");
    const options = parseMenuTextToOptions(combinedText);
    
    if (options.length > 0) {
      setPollOptions(options);
      // Auto-select all new options
      setSelectedOptionIndexes(options.map((_, idx) => idx));
    }
    
    setOcrProcessing(false);
  };

  const selectAllOptions = () => {
    setSelectedOptionIndexes(pollOptions.map((_, idx) => idx));
  };

  const unselectAllOptions = () => {
    setSelectedOptionIndexes([]);
  };

  const toggleOption = (idx: number) => {
    setSelectedOptionIndexes((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const toggleImageSelection = (imageId: string) => {
    setSelectedImageIds(prev => 
      prev.includes(imageId) 
        ? prev.filter(id => id !== imageId)
        : [...prev, imageId]
    );
  };

  const removeImage = (imageId: string) => {
    setImages(prev => prev.filter(img => img.id !== imageId));
    setSelectedImageIds(prev => prev.filter(id => id !== imageId));
  };

  const handleOptionChange = (i: number, val: string) => {
    const copy = [...pollOptions];
    copy[i] = val;
    setPollOptions(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get only selected options
    const finalOptions = pollOptions.filter((_, idx) =>
      selectedOptionIndexes.includes(idx)
    );

    if (!finalOptions.length) {
      alert("Please select at least one option to generate the poll.");
      return;
    }

    setLoading(true);

    try {
      // Upload first image to Supabase Storage if available
      let uploadedImageUrl = null;
      const firstImage = images[0];
      if (firstImage) {
        console.log("Uploading image file to Supabase Storage...");
        uploadedImageUrl = await uploadImageToStorage(firstImage.file);
        if (!uploadedImageUrl) {
          console.error("Failed to upload image");
        }
      }

      // Create poll using existing Supabase structure
      const { data: poll, error: pollError } = await supabase
        .from("polls")
        .insert([{ question, image_url: uploadedImageUrl }])
        .select()
        .single();

      if (pollError || !poll) {
        console.error(pollError);
        throw new Error("Failed to create poll");
      }

      // Insert selected options
      const { error: optError } = await supabase.from("options").insert(
        finalOptions.map((o) => ({
          poll_id: poll.id,
          option_text: o.trim(),
          votes: 0
        }))
      );

      if (optError) {
        console.error(optError);
        throw new Error("Failed to create options");
      }

      router.push(`/poll/${poll.id}`);
    } catch (error) {
      console.error("Poll creation error:", error);
      alert("Failed to create poll. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold">Create a poll</h1>

      {/* Image Input Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Add Images</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ImageCaptureUploader 
            onImageReady={handleImageReady}
            className="w-full"
          />
          
          <div className="space-y-3">
            <h3 className="font-medium">Or choose from device</h3>
            <OcrUploader onImageReady={handleImageReady} />
          </div>
        </div>
      </div>

      {/* Images Gallery */}
      {images.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Your Images ({images.length})</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedImageIds(images.map(img => img.id))}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Select All
              </button>
              <button
                onClick={() => setSelectedImageIds([])}
                className="text-sm text-gray-600 hover:text-gray-800"
              >
                Deselect All
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {images.map((image) => {
              const isSelected = selectedImageIds.includes(image.id);
              
              return (
                <div
                  key={image.id}
                  className={`relative rounded-lg border-2 overflow-hidden transition-all ${
                    isSelected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200'
                  }`}
                >
                  <div 
                    className="cursor-pointer"
                    onClick={() => toggleImageSelection(image.id)}
                  >
                    <img
                      src={image.previewUrl}
                      alt="Uploaded"
                      className="w-full h-32 object-cover"
                    />
                    
                    {/* Status Overlay */}
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      {image.status === "pending" && (
                        <div className="text-white text-center">
                          <div className="text-xs">Ready</div>
                          {isSelected && <div className="text-xs mt-1">✓ Selected</div>}
                        </div>
                      )}
                      {image.status === "processing" && (
                        <div className="text-white text-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mx-auto mb-1"></div>
                          <div className="text-xs">Analyzing...</div>
                        </div>
                      )}
                      {image.status === "done" && (
                        <div className="text-white text-center">
                          <div className="text-lg">✅</div>
                          <div className="text-xs">Complete</div>
                        </div>
                      )}
                      {image.status === "error" && (
                        <div className="text-white text-center">
                          <div className="text-lg">❌</div>
                          <div className="text-xs">Failed</div>
                        </div>
                      )}
                    </div>
                    
                    {/* Selection Indicator */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <div className="text-white text-xs">✓</div>
                      </div>
                    )}
                  </div>
                  
                  {/* Remove Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(image.id);
                    }}
                    className="absolute top-2 left-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs hover:bg-red-600"
                  >
                    ×
                  </button>
                  
                  {/* Source Badge */}
                  <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/70 rounded text-white text-xs">
                    {image.source === "camera" && "📷"}
                    {image.source === "upload" && "🖼️"}
                    {image.source === "file" && "📁"}
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* OCR Controls */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">
                {selectedImageIds.size} image{selectedImageIds.size !== 1 ? 's' : ''} selected
              </span>
              
              {ocrProcessing && (
                <div className="flex items-center gap-2 text-blue-600">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span className="text-sm">Analyzing your photos for menu items… ⏳</span>
                </div>
              )}
              
              {!ocrProcessing && images.some(img => img.status === "done") && (
                <span className="text-sm text-green-600">Got it! We found menu items. ✅</span>
              )}
              
              {!ocrProcessing && images.some(img => img.status === "error") && (
                <span className="text-sm text-red-600">No text detected. Try a clearer photo.</span>
              )}
            </div>
            
            <button
              onClick={runOcrOnSelected}
              disabled={selectedImageIds.size === 0 || ocrProcessing}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Extract Text
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Question</label>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full border rounded-lg px-3 py-2"
            required
          />
        </div>

        <div className="space-y-3">
          <div className="flex gap-2 items-center">
            <label className="block text-sm font-medium">Poll Options</label>
            <button
              type="button"
              onClick={selectAllOptions}
              className="text-xs px-2 py-1 bg-gray-200 rounded hover:bg-gray-300"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={unselectAllOptions}
              className="text-xs px-2 py-1 bg-gray-200 rounded hover:bg-gray-300"
            >
              Unselect All
            </button>
          </div>
          
          <div className="space-y-2">
            {pollOptions.map((opt, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="checkbox"
                  checked={selectedOptionIndexes.includes(idx)}
                  onChange={() => toggleOption(idx)}
                  className="w-4 h-4"
                />
                <input
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  className="flex-1 rounded-lg border px-3 py-2"
                  placeholder={`Option ${idx + 1}`}
                />
              </div>
            ))}
          </div>
          
          <button
            type="button"
            onClick={() => setPollOptions((prev) => [...prev, ""])}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            + Add option
          </button>
        </div>

        <button
          type="submit"
          disabled={loading || selectedOptionIndexes.length === 0}
          className="w-full bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Creating poll..." : "Generate Poll"}
        </button>
      </form>
    </div>
  );
}


