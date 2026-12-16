import { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import axios from 'axios';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ImageUpload({
  currentImageUrl,
  uploadEndpoint,
  onUploadSuccess,
  label = 'Upload Image',
  maxSizeMB = 5,
  accept = 'image/jpeg,image/jpg,image/png,image/webp',
}) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(currentImageUrl);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = maxSizeMB * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`File too large. Maximum size is ${maxSizeMB}MB`);
      return;
    }

    const allowedTypes = accept.split(',');
    if (!allowedTypes.some((type) => file.type === type.trim())) {
      toast.error('Invalid file type. Only JPEG, PNG, and WebP are allowed');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(file);

    try {
      setUploading(true);
      const formData = new FormData();
      const fieldName = uploadEndpoint.includes('photo') ? 'photo' : 'logo';
      formData.append(fieldName, file);

      const uploadApi = axios.create({
        baseURL: api.defaults.baseURL,
        timeout: 30 * 60 * 1000,
      });
      const token = localStorage.getItem('token');
      if (token) {
        uploadApi.defaults.headers.common.Authorization = `Bearer ${token}`;
      }
      delete uploadApi.defaults.headers.common['Content-Type'];

      toast.loading('Uploading image… please wait', { duration: 0, id: 'upload-progress' });
      const response = await uploadApi.post(uploadEndpoint, formData);
      toast.success('Image uploaded successfully');
      toast.dismiss('upload-progress');

      if (onUploadSuccess) {
        onUploadSuccess(response.data.data);
      }
    } catch (error) {
      toast.dismiss('upload-progress');
      let errorMsg = 'Failed to upload image';
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorMsg = 'Upload timed out. Please try with a smaller image.';
      } else if (error.response?.status === 413) {
        errorMsg = `File too large. Maximum size is ${maxSizeMB}MB.`;
      } else if (error.response?.data?.error?.message) {
        errorMsg = error.response.data.error.message;
      } else if (error.message) {
        errorMsg = error.message;
      }
      toast.error(errorMsg);
      setPreview(currentImageUrl);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!currentImageUrl) return;
    if (!window.confirm('Are you sure you want to delete this image?')) return;

    try {
      setUploading(true);
      await api.delete(uploadEndpoint);
      setPreview(null);
      toast.success('Image deleted successfully');
      if (onUploadSuccess) {
        onUploadSuccess({ photoUrl: null, logoUrl: null });
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">{label}</label>
      <div className="flex items-start gap-4">
        <div className="w-28 h-28 shrink-0 bg-neutral-100 dark:bg-neutral-800 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-700 relative group">
          {preview ? (
            <>
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              {currentImageUrl && !uploading && (
                <button
                  onClick={handleDelete}
                  className="absolute top-1.5 right-1.5 p-1 bg-black/60 hover:bg-black/80 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Delete image"
                >
                  <X size={14} />
                </button>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-400 dark:text-neutral-600">
              <ImageIcon size={28} />
            </div>
          )}
          {uploading && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <Loader2 className="text-white animate-spin" size={20} />
            </div>
          )}
        </div>

        <div className="flex-1">
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="w-full btn btn-secondary flex items-center justify-center gap-2"
          >
            <Upload size={16} />
            <span>{uploading ? 'Uploading…' : preview ? 'Change Image' : 'Upload Image'}</span>
          </button>
          <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-500">
            JPEG, PNG, or WebP • Max {maxSizeMB}MB
          </p>
        </div>
      </div>
    </div>
  );
}
