import {
  ArrowUpRight,
  Building2,
  MonitorPlay,
  Compass,
  Trophy,
  ImageIcon,
  X,
  ZoomIn,
  ZoomOut,
  Volume2,
  VolumeX,
  Star,
  ChevronRight,
  ChevronDown,
  Calendar,
  Bell,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import AdmissionPopup from '../../components/common/AdmissionPopup';
import heroVideo from '../../assets/HeroVideo.mp4';
import schoolBannerImg from '../../assets/banner.png';
import directorSirImg from '../../assets/Directorsir.png';
import principalImg from '../../assets/principal.png';
import { subscribeToUpdates } from '../../utils/realtimeSync';

const DEFAULT_GALLERY_IMAGES = [
  { _id: 'img-1', imageUrl: '/gallery/schoolphoto.png', caption: 'Main Academic Campus & Courtyard, Pipariya', category: 'Campus' },
  { _id: 'img-2', imageUrl: '/gallery/sportcmplex.png', caption: 'Inter-House Sports Complex & Playground', category: 'Event' },
  { _id: 'img-3', imageUrl: '/gallery/classrooms.png', caption: 'Modern Digital Smart Classrooms', category: 'Campus' },
  { _id: 'img-4', imageUrl: '/gallery/computerlab.png', caption: 'Advanced Computer Science & IT Lab', category: 'Campus' },
  { _id: 'img-5', imageUrl: '/gallery/library.png', caption: 'Central Knowledge & Reading Library', category: 'Campus' },
  { _id: 'img-6', imageUrl: '/gallery/Directorsir.png', caption: 'Director Mr. Lochan Sagar Prajapati Guiding Educators', category: 'Leadership' },
  { _id: 'img-7', imageUrl: '/gallery/felicitation_1.jpg', caption: 'Hon. District Collector Felicitating MMPS Students', category: 'Achievement' },
  { _id: 'img-8', imageUrl: '/gallery/Ourtechers.png', caption: 'Dedicated Faculty & Educators of Master Mind Public School', category: 'Leadership' }
];

const DEFAULT_ANNOUNCEMENTS = [
  {
    _id: 'ann-1',
    title: 'Admissions Open for Session 2026-27 (Nursery to Class XII)',
    content: 'Master Mind Public Hr. Sec. School (MPBSE Affiliated) welcomes applications for the upcoming 2026-27 session. Merit scholarships, digital smart classrooms, and safe bus transport are available.',
    date: '2026-04-02',
  },
  {
    _id: 'ann-2',
    title: 'Annual Inter-House Sports Championship 2026',
    content: 'Campus athletic sports complex will host track and field events, cricket, badminton, and kho-kho trials this Wednesday. Students must report in full sports uniform.',
    date: '2026-03-25',
  },
  {
    _id: 'ann-3',
    title: 'Quarterly Parent-Teacher Meeting (PTM) for Classes 1 to 12',
    content: 'Parent-Teacher Conference scheduled for this Saturday from 9:00 AM to 1:00 PM. Parents are invited to discuss academic progress and report cards with class teachers.',
    date: '2026-03-18',
  },
  {
    _id: 'ann-4',
    title: 'District High Scorers & Merit Felicitations Announced',
    content: 'Heartiest congratulations to our Class 10 and 12 toppers for achieving distinction marks across Pipariya district. Special recognition awards will be presented on Saturday.',
    date: '2026-03-10',
  }
];

const ADMISSION_FAQS = [
  {
    q: 'What classes and board curriculum are offered at Master Mind Public Hr. Sec. School?',
    a: 'We offer holistic education from Nursery to Class XII (Science, Commerce & Humanities streams) following the Madhya Pradesh Board of Secondary Education (MPBSE) curriculum with modern smart-class pedagogy.'
  },
  {
    q: 'How can parents apply for Admission for Session 2026-27?',
    a: 'Parents can submit the online enquiry/admission form directly via the "Enroll Now" button or visit our Campus Office at Khedapati Mata Mandir Jamada Road, Hathwas, Pipariya between 08:00 AM - 05:00 PM.'
  },
  {
    q: 'What documents are required at the time of admission?',
    a: 'Birth Certificate, Transfer Certificate (TC) from the previous school (for Class 1 onwards), previous academic report card, Aadhaar Card copy of student & parents, and 2 passport-size photographs.'
  },
  {
    q: 'Does the school provide safe transport and CCTV campus security?',
    a: 'Yes, the entire campus and all classrooms are under 24x7 CCTV surveillance, and GPS-monitored school buses cover Pipariya and nearby routes.'
  },
  {
    q: 'Are merit scholarships or fee concessions available?',
    a: 'Yes, deserving students with outstanding academic performance or district-level sports/co-curricular achievements are eligible for merit scholarships.'
  },
];

const TESTIMONIALS = [
  {
    quote: 'The personal attention from teachers and digital smart classrooms have transformed my child’s confidence and spoken English skills.',
    name: 'Rajesh Sharma',
    role: 'Parent — Class 10 Student',
    initials: 'RS',
  },
  {
    quote: 'Safe campus environment, disciplined faculty, and regular Parent-Teacher interactions keep us informed at every step of the academic year.',
    name: 'Sunita Patel',
    role: 'Parent — Class 6 & Class 2',
    initials: 'SP',
  },
  {
    quote: 'From science laboratories to sports competitions, MMPS prepares students not only for board exams but for real-world leadership.',
    name: 'Ankit Verma',
    role: 'Alumni — State Merit Scholar',
    initials: 'AV',
  },
];

const Home = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showAdmissionPopup, setShowAdmissionPopup] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const handleOpenModal = (image) => {
    setZoomLevel(1);
    setSelectedImage(image);
  };

  const handleCloseModal = () => {
    setSelectedImage(null);
    setZoomLevel(1);
  };

  const [announcements, setAnnouncements] = useState(() => {
    const saved = localStorage.getItem('mmps_announcements');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Fallback
      }
    }
    return DEFAULT_ANNOUNCEMENTS;
  });

  const [galleryImages, setGalleryImages] = useState(() => {
    const saved = localStorage.getItem('mmps_gallery');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Fallback
      }
    }
    return DEFAULT_GALLERY_IMAGES;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowAdmissionPopup(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;

    axios.get('/api/public/announcements')
      .then((res) => {
        if (isMounted && Array.isArray(res.data)) {
          setAnnouncements(res.data);
          localStorage.setItem('mmps_announcements', JSON.stringify(res.data));
        }
      })
      .catch(() => {});

    axios.get('/api/public/images')
      .then((res) => {
        if (isMounted && Array.isArray(res.data)) {
          setGalleryImages(res.data);
          localStorage.setItem('mmps_gallery', JSON.stringify(res.data));
        }
      })
      .catch(() => {});

    const unsubAnn = subscribeToUpdates('announcements', () => {
      axios.get('/api/public/announcements')
        .then((res) => {
          if (isMounted && Array.isArray(res.data)) {
            setAnnouncements(res.data);
            localStorage.setItem('mmps_announcements', JSON.stringify(res.data));
          }
        })
        .catch(() => {});
    });

    const unsubGal = subscribeToUpdates('gallery', () => {
      axios.get('/api/public/images')
        .then((res) => {
          if (isMounted && Array.isArray(res.data)) {
            setGalleryImages(res.data);
            localStorage.setItem('mmps_gallery', JSON.stringify(res.data));
          }
        })
        .catch(() => {});
    });

    return () => {
      isMounted = false;
      unsubAnn();
      unsubGal();
    };
  }, []);

  const displayedImages =
    activeCategory === 'All'
      ? galleryImages
      : galleryImages.filter(
          (img) => img.category?.toLowerCase() === activeCategory.toLowerCase()
        );

  return (
    <div className="w-full bg-white text-[#202020] overflow-hidden">
      <AdmissionPopup
        isOpen={showAdmissionPopup}
        onClose={() => setShowAdmissionPopup(false)}
      />

      {/* Lightbox Modal (Clean Light Overlay) */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] bg-[#202020]/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={handleCloseModal}
        >
          <div
            className="max-w-5xl w-full bg-white rounded-lg border border-[#D9D9D9] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#F7F7F7] border-b border-[#D9D9D9] flex items-center justify-between gap-4">
              <div>
                <span className="text-[#151B4B] text-[10px] font-semibold uppercase tracking-[0.12em] block">
                  {selectedImage.category}
                </span>
                <h3 className="text-[#202020] text-sm sm:text-base font-semibold tracking-tight">
                  {selectedImage.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-md border border-[#D9D9D9]">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))))}
                    className="text-[#737373] hover:text-[#151B4B] p-1 transition-colors cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel(1)}
                    className="text-[#202020] hover:text-[#151B4B] font-semibold w-11 text-center text-xs tabular-nums cursor-pointer"
                    title="Reset Zoom to 100%"
                  >
                    {Math.round(zoomLevel * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((prev) => Math.min(4, Number((prev + 0.25).toFixed(2))))}
                    className="text-[#737373] hover:text-[#151B4B] p-1 transition-colors cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  className="text-[#737373] hover:text-[#202020] bg-white hover:bg-[#F7F7F7] p-1.5 rounded-md border border-[#D9D9D9] cursor-pointer"
                  onClick={handleCloseModal}
                  aria-label="Close Preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div
              className="w-full h-[72vh] overflow-auto flex bg-[#F7F7F7] p-4"
              onWheel={(e) => {
                if (e.ctrlKey || e.metaKey) {
                  e.preventDefault();
                  setZoomLevel((prev) => Math.min(Math.max(0.5, Number((prev - e.deltaY * 0.005).toFixed(2))), 4));
                }
              }}
            >
              <img
                src={selectedImage.src}
                alt={selectedImage.title}
                className="m-auto shrink-0 object-contain rounded border border-[#D9D9D9] transition-all duration-150"
                style={
                  zoomLevel === 1
                    ? { maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto' }
                    : { width: `${Math.round(zoomLevel * 100)}%`, maxWidth: 'none', maxHeight: 'none', height: 'auto' }
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* 1. SWISS HERO SECTION */}
      <section className="border-b border-[#151B4B] bg-[#151B4B] text-white pt-12 pb-16 sm:pt-16 sm:pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Typographic Left Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/10 border border-white/20 text-white text-[11px] font-semibold uppercase tracking-[0.12em]">
                MPBSE Affiliated • Nursery to Class XII
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-[-0.03em] leading-[1.06]">
                Link Learning to Life.
              </h1>

              <p className="text-base sm:text-lg text-white/80 max-w-xl leading-relaxed">
                Master Mind Public Hr. Sec. School, Pipariya — building academic discipline, analytical clarity, and ethical character within a modern digital campus.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/admissions#admission-form"
                  className="bg-white hover:bg-[#F7F7F7] text-[#151B4B] border border-white rounded-md font-semibold px-6 py-3 text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>Start Your Journey</span>
                  <ArrowUpRight size={16} strokeWidth={2} />
                </Link>
                <Link
                  to="/about"
                  className="bg-transparent hover:bg-white/10 text-white border border-white/30 rounded-md font-medium px-6 py-3 text-sm inline-flex items-center gap-2 transition-colors"
                >
                  Explore Campus
                </Link>
              </div>

              {/* Swiss Key Facts Strip */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/15 max-w-lg">
                <div>
                  <span className="text-xl sm:text-2xl font-bold text-white tabular-nums block">20+</span>
                  <span className="text-xs text-white/70">Years Legacy</span>
                </div>
                <div>
                  <span className="text-xl sm:text-2xl font-bold text-white tabular-nums block">N – XII</span>
                  <span className="text-xs text-white/70">MPBSE Streams</span>
                </div>
                <div>
                  <span className="text-xl sm:text-2xl font-bold text-white tabular-nums block">2026–27</span>
                  <span className="text-xs text-white/70">Admissions Open</span>
                </div>
              </div>
            </div>

            {/* Clean Architectural Video Frame */}
            <div className="lg:col-span-6">
              <div className="relative rounded-lg border border-white/20 bg-white/10 shadow-sm overflow-hidden aspect-video">
                <video
                  src={heroVideo}
                  autoPlay
                  loop
                  muted={isMuted}
                  playsInline
                  poster="/gallery/schoolphoto.png"
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="absolute bottom-3 right-3 z-20 bg-white/95 hover:bg-white p-2 rounded-md border border-[#D9D9D9] text-[#202020] hover:text-[#151B4B] shadow-sm transition-colors cursor-pointer"
                  title={isMuted ? 'Unmute Campus Video' : 'Mute Campus Video'}
                  aria-label="Toggle Video Sound"
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} className="text-[#151B4B]" />}
                </button>
              </div>
            </div>
          </div>

          {/* Campus & Highlights Strip */}
          <div className="mt-12 pt-8 border-t border-white/15">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                Campus Highlights
              </span>
              <span className="text-xs text-white/70">Click any frame to inspect</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {galleryImages.slice(0, 6).map((img, i) => (
                <button
                  key={img._id || i}
                  onClick={() => handleOpenModal({ src: img.imageUrl, title: img.caption, category: img.category })}
                  className="group relative aspect-square rounded-md overflow-hidden border border-white/20 bg-white/10 hover:border-white transition-colors cursor-pointer"
                >
                  <img
                    src={img.imageUrl}
                    alt={img.caption}
                    className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${img.category === 'Leadership' ? 'object-[50%_25%]' : ''}`}
                    onError={(e) => { e.currentTarget.src = '/gallery/schoolphoto.png'; }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 1B. OFFICIAL 2026 MERIT TOPPERS & ADMISSION BANNER */}
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-white border-b border-[#D9D9D9]">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-1.5">
                Academic Honours 2026
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] tracking-[-0.025em]">
                Our Best Performers &amp; Merit Toppers
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  handleOpenModal({
                    src: schoolBannerImg,
                    title: 'Master Mind Public Hr. Sec. School — Best Performers of 2026 & Admissions Open 2026–27',
                    category: 'Achievement',
                  })
                }
                className="swiss-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ZoomIn size={14} className="text-[#151B4B]" />
                <span>Inspect Full Banner</span>
              </button>
              <Link
                to="/admissions#admission-form"
                className="swiss-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <span>Admissions 2026–27</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              handleOpenModal({
                src: schoolBannerImg,
                title: 'Master Mind Public Hr. Sec. School — Best Performers of 2026 & Admissions Open 2026–27',
                category: 'Achievement',
              })
            }
            className="block w-full rounded-lg overflow-hidden border border-[#D9D9D9] bg-[#F7F7F7] hover:border-[#151B4B] transition-colors shadow-sm cursor-pointer text-left"
          >
            <img
              src={schoolBannerImg}
              alt="Master Mind Public Hr. Sec. School, Pipariya — Best Performers of 2026 Merit Toppers and Admissions Open 2026-27"
              className="w-full h-auto object-contain block"
            />
          </button>
        </div>
      </section>

      {/* 2. OUR SERVICES */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F7F7F7] border-b border-[#D9D9D9]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block">
              Institutional Services
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#202020] tracking-[-0.025em] leading-tight">
              Structured Education Backed by Real Infrastructure
            </h2>
            <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
              From interactive smart classrooms and dedicated science labs to disciplined career mentorship, every facility supports measurable student growth.
            </p>
            <div className="pt-2">
              <Link
                to="/facilities"
                className="swiss-btn-primary px-5 py-2.5 text-xs uppercase tracking-wider inline-flex items-center gap-2"
              >
                <span>View All Facilities</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                icon: <Building2 size={20} strokeWidth={1.75} />,
                title: 'Campus Infrastructure',
                desc: 'CCTV-monitored campus, GPS-tracked transport fleet, athletics grounds, and central library.',
              },
              {
                icon: <MonitorPlay size={20} strokeWidth={1.75} />,
                title: 'Smart Classrooms',
                desc: 'Audio-visual interactive panels and dedicated computer science labs for hands-on discovery.',
              },
              {
                icon: <Compass size={20} strokeWidth={1.75} />,
                title: 'Career Mentorship',
                desc: 'Structured preparation for MPBSE board examinations, Olympiads, and stream selection.',
              },
              {
                icon: <Trophy size={20} strokeWidth={1.75} />,
                title: 'Holistic Development',
                desc: 'Inter-house sports meets, debate competitions, and leadership opportunities year-round.',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="swiss-card p-6"
              >
                <div className="w-10 h-10 rounded-md bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 flex items-center justify-center mb-4">
                  {item.icon}
                </div>
                <h3 className="text-base font-bold text-[#202020] mb-1.5">{item.title}</h3>
                <p className="text-[#404040] text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ACADEMICS & LEARNING ECOSYSTEM */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-[#D9D9D9]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-14">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              Academic Ecosystem
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#202020] tracking-[-0.025em] leading-tight mb-3">
              Programs From Foundational Years Through Senior Secondary
            </h2>
            <p className="text-[#404040] text-sm sm:text-base">
              Clear MPBSE curriculum progression across Primary, Middle, High School, and Class XI–XII streams.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-16">
            <div className="lg:col-span-6">
              <div className="rounded-lg overflow-hidden border border-[#D9D9D9] bg-[#F7F7F7] aspect-[4/3]">
                <img
                  src="/gallery/schoolphoto.png"
                  alt="Master Mind Public School Campus"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-4">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block">
                Academic Stages
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#202020] tracking-tight leading-snug">
                Elementary, Middle, High School &amp; Specialized Streams
              </h3>
              <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
                From foundational literacy and numeracy in Nursery–Class V to analytical Science, Commerce, and Humanities in Classes VI–XII, instruction is guided by subject specialists.
              </p>
              <Link
                to="/admissions"
                className="swiss-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#202020] hover:text-[#151B4B]"
              >
                <span>Explore Academic Programs</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 order-2 lg:order-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#151B4B] block">
                Learning Environment
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#202020] tracking-tight leading-snug">
                Modern Smart Classrooms &amp; Practical Laboratories
              </h3>
              <p className="text-[#404040] text-sm sm:text-base leading-relaxed">
                Visual classroom panels, structured computer science labs, and quiet reading rooms enable active comprehension and continuous assessment.
              </p>
              <Link
                to="/facilities"
                className="swiss-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#202020] hover:text-[#151B4B]"
              >
                <span>Explore Campus Facilities</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="rounded-lg overflow-hidden border border-[#D9D9D9] bg-[#F7F7F7] aspect-[4/3]">
                <img
                  src="/gallery/classrooms.png"
                  alt="Smart Classrooms at MMPS"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. LEADERSHIP */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F7F7F7] border-b border-[#D9D9D9]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              School Leadership
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#202020] tracking-[-0.025em]">
              Guiding Institutional Excellence
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="swiss-card p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-[#D9D9D9] bg-[#F7F7F7] shrink-0">
                  <img
                    src={directorSirImg}
                    alt="Director Mr. Lochan Sagar Prajapati"
                    className="w-full h-full object-cover object-[50%_25%]"
                  />
                </div>
                <div className="text-center sm:text-left flex-1">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 text-[10px] font-semibold uppercase tracking-wider mb-2">
                    Director
                  </span>
                  <h3 className="text-lg font-bold text-[#202020] mb-2">Mr. Lochan Sagar Prajapati</h3>
                  <p className="text-[#404040] text-sm leading-relaxed">
                    &ldquo;Our primary goal is to empower students with sound knowledge, strong ethical character, and the analytical discipline needed to thrive.&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <div className="swiss-card p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-[#D9D9D9] bg-[#F7F7F7] shrink-0">
                  <img
                    src={principalImg}
                    alt="Principal Mrs. Anita Prajapati"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="text-center sm:text-left flex-1">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#EEF0F8] text-[#151B4B] border border-[#151B4B]/20 text-[10px] font-semibold uppercase tracking-wider mb-2">
                    Principal
                  </span>
                  <h3 className="text-lg font-bold text-[#202020] mb-2">Mrs. Anita Prajapati</h3>
                  <p className="text-[#404040] text-sm leading-relaxed">
                    &ldquo;Education is a shared journey between teachers, parents, and students—cultivating curiosity, accountability, and confidence in every child.&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-[#D9D9D9]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
                Parent Community
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#202020] tracking-[-0.025em]">
                Trusted by Families Across Pipariya
              </h2>
            </div>
            <Link to="/about" className="swiss-btn-secondary px-4 py-2 text-xs font-semibold shrink-0">
              About Our School
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, idx) => (
              <div key={idx} className="swiss-card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-[#151B4B] mb-4">
                    {[...Array(5)].map((_, s) => (
                      <Star key={s} size={13} fill="currentColor" />
                    ))}
                  </div>
                  <p className="text-[#202020] text-sm leading-relaxed mb-6">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-[#D9D9D9]">
                  <div className="w-9 h-9 rounded-md bg-[#F7F7F7] border border-[#D9D9D9] text-[#202020] font-semibold text-xs flex items-center justify-center shrink-0">
                    {t.initials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#202020]">{t.name}</p>
                    <p className="text-xs text-[#737373]">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. NEWS, ANNOUNCEMENTS & CAMPUS GALLERY */}
      <section id="announcements" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F7F7F7] border-b border-[#D9D9D9]">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              Noticeboard &amp; Archive
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#202020] tracking-[-0.025em] mb-2">
              News &amp; Campus Events
            </h2>
            <p className="text-[#404040] text-sm sm:text-base">
              Official school announcements, PTM schedules, and moments across campus life.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-14">
            {announcements.map((ann, idx) => (
              <div key={ann._id || idx} className="swiss-card p-6">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EEF0F8] border border-[#151B4B]/20 text-[#151B4B] text-[10px] font-semibold uppercase tracking-wider">
                    <Bell size={11} /> Notice
                  </span>
                  <span className="text-xs text-[#737373] flex items-center gap-1.5 tabular-nums">
                    <Calendar size={13} />
                    {new Date(ann.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#202020] mb-1.5 leading-snug">
                  {ann.title}
                </h3>
                <p className="text-[#404040] text-sm leading-relaxed">
                  {ann.content}
                </p>
              </div>
            ))}
          </div>

          {/* Campus Gallery Filter + Grid */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pt-8 border-t border-[#D9D9D9]">
            <h3 className="text-xl sm:text-2xl font-bold text-[#202020] tracking-tight">Campus Gallery</h3>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Campus', 'Event', 'Leadership', 'Achievement'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                    activeCategory === cat
                      ? 'bg-[#151B4B] text-white border-[#151B4B]'
                      : 'bg-white text-[#737373] hover:text-[#202020] border-[#D9D9D9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedImages.length === 0 ? (
              <div className="col-span-full text-center py-14 bg-white rounded-lg border border-dashed border-[#D1D5DB]">
                <ImageIcon size={32} className="mx-auto text-[#737373] mb-2" />
                <h3 className="text-sm font-semibold text-[#202020]">No Photos In This Category</h3>
                <p className="text-xs text-[#737373] mt-1">Images uploaded by administration appear here live.</p>
              </div>
            ) : (
              displayedImages.map((image, index) => (
                <div
                  key={image._id || image.imageUrl || index}
                  className="swiss-card group overflow-hidden cursor-pointer"
                  onClick={() => handleOpenModal({ src: image.imageUrl, title: image.caption, category: image.category })}
                >
                  <div className="relative aspect-[4/3] bg-[#F7F7F7] overflow-hidden border-b border-[#D9D9D9]">
                    <img
                      src={image.imageUrl}
                      alt={image.caption}
                      loading="lazy"
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${image.category === 'Leadership' ? 'object-[50%_25%]' : ''}`}
                      onError={(e) => { e.currentTarget.src = '/gallery/schoolphoto.png'; }}
                    />
                  </div>
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[#151B4B] text-[10px] font-semibold uppercase tracking-[0.12em] block mb-0.5">
                        {image.category || 'Campus'}
                      </span>
                      <h4 className="text-[#202020] text-sm font-semibold line-clamp-1">
                        {image.caption}
                      </h4>
                    </div>
                    <ZoomIn size={15} className="text-[#737373] group-hover:text-[#151B4B] shrink-0 mt-1" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 7. ADMISSIONS FAQ */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white border-b border-[#D9D9D9]">
        <div className="max-w-3xl mx-auto">
          <div className="mb-10">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl font-bold text-[#202020] tracking-[-0.025em] mb-2">
              Admissions &amp; Campus Information
            </h2>
            <p className="text-[#404040] text-sm sm:text-base">
              Key details regarding Session 2026–27 enrollment, documentation, and campus facilities.
            </p>
          </div>

          <div className="divide-y divide-[#D9D9D9] border border-[#D9D9D9] rounded-lg bg-white overflow-hidden">
            {ADMISSION_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-semibold text-[#202020] hover:bg-[#F7F7F7] transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <span className="text-[#737373] shrink-0">
                      {isOpen ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#737373] leading-relaxed border-t border-[#D9D9D9] pt-3 bg-[#F7F7F7]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. BOTTOM CTA */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F7F7F7]">
        <div className="max-w-4xl mx-auto swiss-card p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#151B4B] block mb-2">
              Session 2026–27
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#202020] tracking-[-0.025em] mb-2">
              Link Learning To Life.
            </h2>
            <p className="text-[#404040] text-sm sm:text-base max-w-xl leading-relaxed">
              Enroll at Master Mind Public Hr. Sec. School, Pipariya for structured academics and lasting personal growth.
            </p>
          </div>
          <Link
            to="/admissions#admission-form"
            className="swiss-btn-primary px-6 py-3 text-sm inline-flex items-center justify-center gap-2 shrink-0"
          >
            <span>Register Today</span>
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
