import { useState, useEffect } from 'react';
import axios from 'axios';
import { Image as ImageIcon, Trash2, Plus, Sparkles, CheckCircle2 } from 'lucide-react';
import { broadcastUpdate } from '../../utils/realtimeSync';
import schoolFrontImg from '../../assets/School_front.png';
import sportsComplexImg from '../../assets/Sportcomplex.png';
import scienceLabImg from '../../assets/sciencelab.png';
import computerLabImg from '../../assets/ComputerLab.png';
import libraryImg from '../../assets/Library.png';
import busServicesImg from '../../assets/Busservices.png';
import lunchAreaImg from '../../assets/LunchArea.png';
import auditoriumImg from '../../assets/Auditorium.png';
import innovationCenterImg from '../../assets/innovationcenter.png';

const DEFAULT_GALLERY = [
  {
    _id: 'img-1',
    imageUrl: schoolFrontImg,
    caption: 'Main Academic Campus & Courtyard, Panchmari',
    category: 'Campus',
  },
  {
    _id: 'img-2',
    imageUrl: sportsComplexImg,
    caption: 'Inter-House Sports Complex & Playground',
    category: 'Event',
  },
  {
    _id: 'img-3',
    imageUrl: scienceLabImg,
    caption: 'Physics, Chemistry & Biology Science Labs',
    category: 'Campus',
  },
  {
    _id: 'img-4',
    imageUrl: computerLabImg,
    caption: 'Advanced Computer Science & IT Lab',
    category: 'Campus',
  },
  {
    _id: 'img-5',
    imageUrl: libraryImg,
    caption: 'Central Knowledge & Reading Library',
    category: 'Campus',
  },
  {
    _id: 'img-6',
    imageUrl: busServicesImg,
    caption: 'GPS-Enabled Campus Bus Transport',
    category: 'Campus',
  },
  {
    _id: 'img-7',
    imageUrl: lunchAreaImg,
    caption: 'Hygienic Student Lunch Area & Cafeteria',
    category: 'Campus',
  },
  {
    _id: 'img-8',
    imageUrl: auditoriumImg,
    caption: 'Modern Campus Auditorium & Cultural Hall',
    category: 'Event',
  },
  {
    _id: 'img-9',
    imageUrl: innovationCenterImg,
    caption: 'Innovation, STEM & Robotics Center',
    category: 'Campus',
  },
];

const ManageImages = () => {
  const [images, setImages] = useState(() => {
    const saved = localStorage.getItem('mmps_gallery');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Fallback
      }
    }
    return DEFAULT_GALLERY;
  });
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('Campus');
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState(null);
  const [successToast, setSuccessToast] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const loadFromApi = async () => {
      try {
        const res = await axios.get('/api/management/images', { withCredentials: true });
        if (Array.isArray(res.data)) {
          setImages(res.data);
          localStorage.setItem('mmps_gallery', JSON.stringify(res.data));
        }
      } catch {
        // Fallback
      }
    };
    loadFromApi();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!caption.trim() && !file && !imageUrl) return;

    setUploading(true);

    const formData = new FormData();
    formData.append('caption', caption);
    formData.append('category', category);
    if (file) {
      formData.append('image', file);
    } else if (imageUrl) {
      formData.append('imageUrl', imageUrl);
    }

    let previewUrl = imageUrl;
    if (file) {
      previewUrl = URL.createObjectURL(file);
    }

    let createdItem = null;
    try {
      const res = await axios.post('/api/management/images', formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?._id) {
        createdItem = res.data;
      }
    } catch {
      // Offline fallback
    }

    const newImg = createdItem || {
      _id: `img-${Date.now()}`,
      imageUrl: previewUrl || schoolFrontImg,
      caption: caption || 'Campus Photograph',
      category: category || 'Campus',
      createdAt: new Date().toISOString(),
    };

    const updated = [newImg, ...images];
    setImages(updated);
    localStorage.setItem('mmps_gallery', JSON.stringify(updated));
    broadcastUpdate('gallery', updated);

    setCaption('');
    setImageUrl('');
    setFile(null);
    setUploading(false);
    setSuccessToast('Photo added and live in the school gallery!');
    setTimeout(() => setSuccessToast(''), 4000);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this photo from the gallery?')) {
      try {
        await axios.delete(`/api/management/images/${id}`, { withCredentials: true });
      } catch {
        // Fallback
      }

      const updated = images.filter((img) => String(img._id) !== String(id));
      setImages(updated);
      localStorage.setItem('mmps_gallery', JSON.stringify(updated));
      broadcastUpdate('gallery', updated);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-6 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-fade-in border border-emerald-400">
          <CheckCircle2 size={20} />
          <span className="font-semibold text-sm">{successToast}</span>
        </div>
      )}

      {/* Header */}
      <div className="swiss-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-1">
            Campus Media CMS
          </span>
          <h1 className="text-2xl font-bold text-[#202020] tracking-tight">
            Campus Gallery Management
          </h1>
          <p className="text-[#737373] text-sm mt-1">
            Upload and curate photos that automatically sync across the public gallery.
          </p>
        </div>
      </div>

      {/* Add New Photo Card */}
      <div className="swiss-card p-5 sm:p-8">
        <div className="flex items-center gap-2 mb-4 sm:mb-6">
          <Sparkles className="text-amber-500" size={18} />
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Upload New Photo</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 sm:mb-2">
                Caption / Description *
              </label>
              <input
                type="text"
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Annual Sports Day 100m Sprint Finals"
                className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 sm:mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs sm:text-sm bg-white"
              >
                <option value="Campus">Campus</option>
                <option value="Achievement">Achievement</option>
                <option value="Event">Event</option>
                <option value="Leadership">Leadership</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 sm:mb-2">
                Option A: Upload Image File
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setFile(e.target.files[0] || null)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none text-xs sm:text-sm text-slate-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 sm:mb-2">
                Option B: Or Direct Image URL
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or /gallery/..."
                className="w-full px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1 sm:pt-2">
            <button
              type="submit"
              disabled={uploading}
              className="w-full sm:w-auto justify-center px-6 py-2.5 swiss-btn-primary text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus size={16} />
              <span>{uploading ? 'Publishing...' : 'Add Photo to Gallery'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Live Photos List */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 px-1">
          Currently Live Photos ({images.length})
        </h2>

        {images.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            No photos in the gallery currently. Use the form above to add one.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {images.map((img) => (
              <div
                key={img._id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-all"
              >
                <div className="relative aspect-video bg-slate-100 overflow-hidden">
                  <img
                    src={img.imageUrl}
                    alt={img.caption}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => { e.currentTarget.src = schoolFrontImg; }}
                  />
                  <span className="absolute top-2 left-2 bg-white/95 text-[#151B4B] border border-[#D9D9D9] text-[10px] font-semibold uppercase px-2 py-0.5 rounded">
                    {img.category || 'Campus'}
                  </span>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <p className="text-xs font-bold text-slate-800 line-clamp-1">{img.caption}</p>
                  <button
                    onClick={() => handleDelete(img._id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                    title="Delete Photo"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageImages;
