"use client";

import { useRef, useState, useCallback, useEffect } from "react";

type ReadyImage = {
  file: File;
  previewUrl: string;
  source: "camera" | "upload" | "file";
};

type ImageCaptureUploaderProps = {
  onImageReady: (img: ReadyImage) => void;
  className?: string;
};

export default function ImageCaptureUploader({ 
  onImageReady, 
  className = "" 
}: ImageCaptureUploaderProps) {
  // State management
  const [mode, setMode] = useState<"select" | "camera" | "preview">("select");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isActive, setIsActive] = useState(false);
  
  // Refs
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);


  // Handle camera access and start video stream
  const startCamera = async () => {
    setError(null);
    setIsInitializing(true);
    setIsActive(false);
    setMode("camera");
    
    // Stop previous stream if any
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    
    try {
      console.log("Requesting camera access...");
      
      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser");
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true,
        audio: false
      });
      
      console.log("Camera access granted, stream:", stream);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        videoRef.current.onloadedmetadata = () => {
          console.log("Video metadata loaded");
          videoRef.current?.play()
            .then(() => {
              console.log("Video playing successfully");
              setIsInitializing(false);
              setIsActive(true);
            })
            .catch(err => {
              console.error("Video play error:", err);
              setIsInitializing(false);
            });
        };
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      
      if (err.name === "NotAllowedError") {
        setError("Camera access was denied. Please allow camera access and try again, or upload an image instead.");
      } else if (err.name === "NotFoundError") {
        setError("No camera found on this device. You can upload an image from your device instead.");
      } else {
        setError(`Camera failed: ${err.message}. You can upload an image instead.`);
      }
      
      setIsInitializing(false);
      setMode("select");
    }
  };


  // Stop camera stream and cleanup
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  // Capture photo from video stream
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to blob and create File
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
      const previewUrl = URL.createObjectURL(blob);
      
      setCapturedImage(previewUrl);
      setMode("preview");
      
      // Stop camera after capture
      stopCamera();
      
      // Call the centralized handler
      onImageReady({
        file,
        previewUrl,
        source: "camera",
      });
    }, "image/jpeg", 0.9);
  };


  // Handle file upload from device
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    const previewUrl = URL.createObjectURL(file);
    
    onImageReady({
      file,
      previewUrl,
      source: "upload",
    });
  };

  // Handle using captured image
  const handleUseCapturedImage = () => {
    // Image was already processed in capturePhoto via onImageReady
    // Just reset the UI
    setCapturedImage(null);
    setMode("select");
  };

  // Handle retake - restart camera
  const handleRetake = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setCapturedImage(null);
    startCamera();
  };

  // Reset to initial state
  const resetToSelect = () => {
    stopCamera();
    setCapturedImage(null);
    setMode("select");
    setError(null);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-6 shadow-sm ${className}`}>
      <h3 className="text-lg font-semibold mb-4">Add Image</h3>
      
      {/* Error display */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-700 text-sm">{error}</p>
          {mode === "select" && (
            <button
              onClick={startCamera}
              className="mt-2 text-sm text-red-600 underline hover:text-red-800"
            >
              Try Camera Again
            </button>
          )}
        </div>
      )}

      {/* Mode: Select action */}
      {mode === "select" && (
        <div className="space-y-3">
          <button
            onClick={startCamera}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            disabled={uploading}
          >
            📷 Take a Picture
          </button>
          
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            disabled={uploading}
          >
            🖼️ Upload Image
          </button>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      )}

      {/* Mode: Camera view */}
      {mode === "camera" && (
        <div className="space-y-4">
          <div className="relative bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              controls={false}
              className="w-full h-64 object-cover bg-gray-800"
              onLoadedData={() => {
                console.log("Video data loaded");
              }}
              onPlaying={() => {
                console.log("Video is now playing");
              }}
              onWaiting={() => {
                console.log("Video is waiting for data");
              }}
            />
            {/* Loading indicator while camera initializes */}
            {isInitializing && (
              <div className="absolute inset-0 flex items-center justify-center text-white">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                  <p className="text-sm">Initializing camera...</p>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={capturePhoto}
              disabled={!isActive || isInitializing}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              📸 Capture
            </button>
            <button
              onClick={resetToSelect}
              className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
          
          {/* Debug info */}
          <div className="text-xs text-gray-500 mt-2 p-2 bg-gray-100 rounded">
            <div>Stream status: {streamRef.current ? '✅ Active' : '❌ Not active'}</div>
            <div>Video tracks: {streamRef.current?.getVideoTracks().length || 0}</div>
            <div>Initializing: {isInitializing ? '⏳' : '✅'}</div>
            <div>Video ready: {isActive ? '✅' : '❌'}</div>
            <div>Browser: {navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Safari') ? 'Safari' : 'Other'}</div>
          </div>
        </div>
      )}

      {/* Mode: Preview captured image */}
      {mode === "preview" && capturedImage && (
        <div className="space-y-4">
          <div className="relative bg-gray-100 rounded-lg overflow-hidden">
            <img
              src={capturedImage}
              alt="Captured"
              className="w-full h-64 object-cover"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={handleUseCapturedImage}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              ✅ Use This Photo
            </button>
            <button
              onClick={handleRetake}
              className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
            >
              🔄 Retake
            </button>
            <button
              onClick={resetToSelect}
              className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}


      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
