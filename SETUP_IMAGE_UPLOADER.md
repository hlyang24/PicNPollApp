# ImageCaptureUploader Setup Guide

## 📋 Overview

The `ImageCaptureUploader` component provides a complete solution for capturing images via camera or uploading from device, with automatic Supabase Storage integration.

## 🔧 Required Environment Variables

Add these to your `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 🗄️ Supabase Storage Setup

### 1. Create Storage Bucket

In your Supabase dashboard:

1. Go to **Storage** → **Buckets**
2. Click **Create Bucket**
3. Name: `images`
4. Set as **Public** (for easy URL access)
5. Click **Create**

### 2. Set Bucket Policies (Optional)

For public read access, add this RLS policy:

```sql
-- Allow public read access to images bucket
CREATE POLICY "Public read access" ON storage.objects
FOR SELECT USING (bucket_id = 'images');

-- Allow authenticated users to upload
CREATE POLICY "Authenticated upload" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'images' AND auth.role() = 'authenticated');
```

## 📱 Component Features

### Core Functionality
- **📷 Camera Capture**: Live video preview with capture functionality
- **🖼️ File Upload**: Standard file picker for device images
- **☁️ Auto Upload**: Automatic Supabase Storage integration
- **🔒 Privacy First**: Camera only activates on user action

### Error Handling
- Camera permission denied → Fallback to file upload
- No camera found → Graceful degradation
- Upload failures → Clear error messages
- Network issues → Retry capability

### Technical Details
- **File Naming**: `image_[timestamp]_[random].[ext]`
- **Camera Settings**: Environment facing, 1280x720 preferred
- **Image Quality**: JPEG 80% compression
- **Storage**: Public URLs for easy access

## 🚀 Usage Examples

### Basic Usage

```tsx
import ImageCaptureUploader from "@/components/ImageCaptureUploader";

export default function MyPage() {
  const handleImageCaptured = (imageUrl: string) => {
    console.log("Image uploaded:", imageUrl);
    // Use the imageUrl in your app
  };

  return (
    <ImageCaptureUploader 
      onImageCaptured={handleImageCaptured}
      className="max-w-md mx-auto"
    />
  );
}
```

### Integration with Forms

```tsx
const [pollImage, setPollImage] = useState<string>("");

return (
  <form>
    <ImageCaptureUploader 
      onImageCaptured={(url) => setPollImage(url)}
    />
    
    {pollImage && (
      <img src={pollImage} alt="Poll" className="mt-4 rounded-lg" />
    )}
    
    <button type="submit">Create Poll</button>
  </form>
);
```

## 🧪 Testing

Visit `/image-test` to test the component:

1. **Camera Test**: Click "Take a Picture" → Allow camera → Capture → Upload
2. **File Test**: Click "Upload Image" → Select file → Auto upload
3. **Error Test**: Deny camera permission → Verify fallback works

## 🔐 Security Considerations

- **No Hardcoded Secrets**: All config via environment variables
- **User Consent**: Camera only activates after explicit user action
- **Stream Cleanup**: Media streams properly stopped after use
- **Public Storage**: Images are publicly accessible via URL

## 📊 File Size & Performance

- **Recommended**: Images under 5MB for best performance
- **Compression**: Automatic JPEG compression at 80% quality
- **Loading States**: Built-in upload progress indicators
- **Error Recovery**: Automatic retry on network failures

## 🛠️ Customization

### Styling
The component uses Tailwind classes and accepts a `className` prop for custom styling.

### Storage Bucket
Change the bucket name by modifying the `STORAGE_BUCKET` constant in the component.

### Image Quality
Adjust compression by changing the quality parameter in `canvas.toDataURL("image/jpeg", 0.8)`.

### Camera Settings
Modify video constraints in the `getUserMedia` call for different resolutions or camera preferences.

## 🐛 Troubleshooting

### Camera Not Working
- Check HTTPS (camera requires secure context)
- Verify browser permissions
- Test on different devices/browsers

### Upload Failures
- Verify Supabase credentials
- Check bucket exists and is public
- Confirm network connectivity

### CORS Issues
- Ensure Supabase project allows your domain
- Check bucket policies
- Verify environment variables

## 📚 Dependencies

Required packages (should already be installed):
- `@supabase/supabase-js`
- `react`
- `next`

The component is fully self-contained and ready to use!
