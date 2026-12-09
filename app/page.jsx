"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Globe,
  Box,
  Palette,
  Wallet,
  RefreshCw,
  Handshake,
  CheckCircle2,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  Star,
} from "lucide-react";
import { portfolioData } from "../data/portfolio";
import { reviewsData } from "../data/reviews";

// Daftar Kategori Filter (Sinkron dengan properti category di data/portfolio.js)
const CATEGORIES = ["Semua", "Media Ajar Web", "AR & 3D", "UI/UX & Desain"];

// Palet Warna Referensi untuk Hover Overlay (Hijau Emerald, Oranye Amber, Biru Langit)
const HOVER_COLOR_PALETTE = [
  "from-emerald-400/90 to-teal-500/90",
  "from-amber-400/90 to-orange-500/90",
  "from-sky-400/90 to-blue-600/90",
];

// Helper penentu warna hover random yang konsisten dari HOVER_COLOR_PALETTE
const getRandomReferenceGradient = (seedKey) => {
  const str = String(seedKey);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 997;
  }
  return HOVER_COLOR_PALETTE[Math.abs(hash) % HOVER_COLOR_PALETTE.length];
};

// Helper konversi berbagai format URL YouTube (watch?v=, youtu.be/, shorts/, embed/)
// menjadi URL embed yang langsung berputar otomatis TANPA AUDIO (autoplay=1&mute=1)
const getYouTubeMutedEmbedUrl = (url) => {
  if (typeof url !== "string" || !url.trim()) return null;
  const trimmed = url.trim();

  // Ekstrak 11 karakter YouTube Video ID dari berbagai format link YouTube
  const regExp =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i;
  const match = trimmed.match(regExp);

  if (match && match[1]) {
    const videoId = match[1];
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&rel=0&modestbranding=1&playsinline=1`;
  }

  // Fallback jika user sudah memasukkan link embed khusus lainnya
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const separator = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${separator}autoplay=1&mute=1`;
  }

  return null;
};

// Helper pengecekan apakah link_produk berisi URL valid dan tidak kosong
const hasValidUrl = (link) => {
  return typeof link === "string" && link.trim().length > 0;
};

// Helper menghasilkan inisial nama untuk fallback avatar review
const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

// Helper untuk Ikon & Badge Kategori
const CATEGORY_META = {
  "UI/UX & Desain": {
    badgeStyle: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    icon: Palette,
  },
  "Media Ajar Web": {
    badgeStyle: "bg-orange-50 text-orange-600 border-orange-200/80",
    icon: Globe,
  },
  "AR & 3D": {
    badgeStyle: "bg-blue-50 text-blue-600 border-blue-200/80",
    icon: Box,
  },
};

const TOS_ITEMS = [
  {
    id: "dp",
    title: "Sistem DP 50%",
    description:
      "Proyek mulai dikerjakan setelah pembayaran Down Payment (DP) 50% diterima untuk mengamankan slot pengerjaan.",
    icon: Wallet,
    iconBg: "bg-blue-50 text-blue-600 border-blue-100",
  },
  {
    id: "revisi",
    title: "Batasan Revisi",
    description:
      "Maksimal 3 kali revisi minor (perubahan warna, teks, pergeseran letak). Revisi mayor dikenakan biaya tambahan.",
    icon: RefreshCw,
    iconBg: "bg-emerald-50 text-emerald-500 border-emerald-100",
  },
  {
    id: "sow",
    title: "Cakupan Proyek (SoW)",
    description:
      "Kesepakatan fitur dan kontrak divalidasi dan disetujui bersama secara tertulis melalui WhatsApp sebelum pengerjaan.",
    icon: Handshake,
    iconBg: "bg-amber-50 text-amber-500 border-amber-100",
  },
];

export default function CustomDigitalPortfolio() {
  const [activeFilter, setActiveFilter] = useState("Semua");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [randomHoverMap, setRandomHoverMap] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalSlideIndex, setModalSlideIndex] = useState(0);
  const [failedAvatars, setFailedAvatars] = useState({});
  const carouselRef = useRef(null);

  // Assign warna hover secara acak (mengikuti palet referensi) untuk setiap item data
  useEffect(() => {
    setRandomHoverMap((prevMap) => {
      const updatedMap = { ...prevMap };
      portfolioData.forEach((item) => {
        if (!updatedMap[item.id]) {
          const randomIndex = Math.floor(
            Math.random() * HOVER_COLOR_PALETTE.length
          );
          updatedMap[item.id] = HOVER_COLOR_PALETTE[randomIndex];
        }
      });
      return updatedMap;
    });
  }, []);

  // Tutup modal pop-up dengan tombol Escape & kunci scroll body saat modal terbuka
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedProduct(null);
      }
    };

    if (selectedProduct) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedProduct]);

  // Filter data dari data/portfolio.js berdasarkan state activeFilter
  const filteredPortfolio =
    activeFilter === "Semua"
      ? portfolioData
      : portfolioData.filter((item) => item.category === activeFilter);

  // Reset posisi scroll ke awal setiap kali filter kategori berubah
  useEffect(() => {
    setActiveIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  }, [activeFilter]);

  // Fungsi bantu untuk menggeser carousel ke kartu tertentu
  const scrollToCard = (index) => {
    const container = carouselRef.current;
    if (!container) return;
    const cards = container.children;
    if (!cards || !cards[index]) return;

    const targetCard = cards[index];
    const scrollPosition =
      targetCard.offsetLeft -
      (container.clientWidth - targetCard.clientWidth) / 2;

    container.scrollTo({
      left: Math.max(0, scrollPosition),
      behavior: "smooth",
    });
    setActiveIndex(index);
  };

  // Auto-scroll setiap 3000ms (berhenti otomatis ketika pop-up terbuka atau sedang di-hover)
  useEffect(() => {
    const container = carouselRef.current;
    if (
      !container ||
      filteredPortfolio.length <= 1 ||
      isPaused ||
      selectedProduct
    )
      return;

    const interval = setInterval(() => {
      const nextIndex = (activeIndex + 1) % filteredPortfolio.length;
      scrollToCard(nextIndex);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeIndex, filteredPortfolio.length, isPaused, selectedProduct]);

  // URL YouTube (tanpa audio) untuk produk yang sedang dipilih di Pop Up
  const selectedYoutubeEmbedUrl = selectedProduct
    ? getYouTubeMutedEmbedUrl(selectedProduct.video_produk)
    : null;

  // Daftar gambar slide untuk produk yang memiliki preview_images
  const selectedPreviewImages = Array.isArray(selectedProduct?.preview_images)
    ? selectedProduct.preview_images.filter((url) => hasValidUrl(url))
    : [];

  // Reset slide index saat produk yang dipilih berubah
  useEffect(() => {
    setModalSlideIndex(0);
  }, [selectedProduct]);

  // Auto-slide gambar terus-menerus pada pop-up preview (setiap 2500ms)
  useEffect(() => {
    if (
      !selectedProduct ||
      selectedYoutubeEmbedUrl ||
      selectedPreviewImages.length <= 1
    ) {
      return;
    }

    const slideInterval = setInterval(() => {
      setModalSlideIndex(
        (prev) => (prev + 1) % selectedPreviewImages.length
      );
    }, 2500);

    return () => clearInterval(slideInterval);
  }, [selectedProduct, selectedYoutubeEmbedUrl, selectedPreviewImages.length]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-yellow-400 selection:text-slate-900">
      <main className="w-full max-w-md md:max-w-3xl lg:max-w-6xl mx-auto min-h-screen relative overflow-hidden bg-slate-50 shadow-[0_0_50px_rgba(15,23,42,0.06)] lg:shadow-none pb-32 md:pb-36 md:px-6 lg:px-10 md:pt-6 lg:pt-8">
        
        {/* 1. LATAR BELAKANG MESH GRADIENT / BLOBS */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-72 -left-24 md:top-20 md:left-10 w-96 h-96 lg:w-[32rem] lg:h-[32rem] rounded-full bg-blue-200/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[34rem] -right-24 md:top-64 md:right-0 w-96 h-96 lg:w-[30rem] lg:h-[30rem] rounded-full bg-cyan-100/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 -left-20 md:bottom-20 md:left-1/3 w-80 h-80 lg:w-96 lg:h-96 rounded-full bg-blue-100/60 blur-3xl"
        />

        {/* 2. HERO SECTION */}
        <header className="relative z-10 overflow-hidden rounded-b-[2.5rem] md:rounded-[2.75rem] bg-gradient-to-br from-[#0a3880] via-[#0c63b8] to-[#12a8e3] px-6 pt-10 pb-6 md:px-12 md:py-12 lg:px-16 lg:py-14 text-white shadow-lg shadow-blue-900/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 md:-top-28 md:-right-20 w-72 h-72 md:w-96 md:h-96 lg:w-[28rem] lg:h-[28rem] rounded-full border-[28px] md:border-[38px] border-white/15 bg-cyan-300/10"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute -bottom-32 right-48 w-64 h-64 rounded-full border-[20px] border-white/10"
          />

          <div className="relative z-10 lg:flex lg:items-end lg:justify-between lg:gap-12">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] md:text-xs font-bold tracking-wider uppercase text-white/95">
                <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                <span>CREATIVE STUDIO</span>
              </div>

              <h1 className="mt-5 text-[2rem] md:text-4xl lg:text-5xl leading-[1.18] lg:leading-[1.12] font-black tracking-tight">
                <span className="block text-white drop-shadow-sm">
                  Kreator Custom
                </span>
                <span className="block mt-0.5 bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-400 text-transparent bg-clip-text drop-shadow-sm">
                  Produk Digital
                </span>
              </h1>

              <p className="mt-4 text-[13.5px] md:text-base text-white/90 leading-[1.65] md:leading-relaxed font-normal pr-2 md:max-w-xl">
                Bawa ide brilianmu dan mari wujudkan menjadi aplikasi, media
                interaktif, hingga aset desain profesional. Belum ada bayangan?
                Mari berdiskusi santai, kami siap merancang solusi digital
                inovatif yang dirancang khusus untuk kebutuhanmu.
              </p>
            </div>

            {/* Pill Badge Glassmorphism: KARYA KAMI */}
            <div className="mt-7 lg:mt-0 shrink-0">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 md:px-5 md:py-2 rounded-full bg-white/90 backdrop-blur-md border border-white shadow-sm">
                <span className="relative flex h-2 w-2 md:h-2.5 md:w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 md:h-2.5 md:w-2.5 bg-yellow-500" />
                </span>
                <span className="text-[11px] md:text-xs font-extrabold tracking-widest uppercase text-[#0c3c84]">
                  KARYA KAMI
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* 3. FITUR FILTER KATEGORI (INTERAKTIF) */}
        <section
          className="relative z-10 mt-3.5 md:mt-7 px-6 md:px-0 flex items-center justify-between gap-4"
          aria-label="Filter Kategori"
        >
          <div className="flex overflow-x-auto gap-2.5 md:gap-3 py-1 no-scrollbar">
            {CATEGORIES.map((category) => {
              const isActive = activeFilter === category;
              return (
                <button
                  key={category}
                  onClick={() => setActiveFilter(category)}
                  className={`shrink-0 px-4 py-2 md:px-5 md:py-2.5 rounded-full text-xs md:text-sm font-bold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-[#0a3880] text-white shadow-md shadow-blue-900/20"
                      : "bg-white text-slate-600 border border-slate-200/80 shadow-sm hover:bg-slate-100"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Karya Sebelumnya"
              onClick={() => {
                const prev =
                  (activeIndex - 1 + filteredPortfolio.length) %
                  filteredPortfolio.length;
                scrollToCard(prev);
              }}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-slate-700 hover:bg-[#0a3880] hover:text-white hover:border-[#0a3880] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Karya Selanjutnya"
              onClick={() => {
                const next = (activeIndex + 1) % filteredPortfolio.length;
                scrollToCard(next);
              }}
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-slate-700 hover:bg-[#0a3880] hover:text-white hover:border-[#0a3880] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* 4. BAGIAN PORTOFOLIO CAROUSEL (Menampilkan mediaUrl pada Card ketika belum diklik) */}
        <section className="relative z-10 mt-5 md:mt-6" aria-label="Daftar Karya">
          <div
            ref={carouselRef}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 px-6 md:px-1 pb-4 no-scrollbar scroll-smooth"
          >
            {filteredPortfolio.map((item) => {
              const meta = CATEGORY_META[item.category] || {
                badgeStyle: "bg-blue-50 text-blue-600 border-blue-200/80",
                icon: Globe,
              };
              const IconComponent = meta.icon;

              const hoverGradient =
                randomHoverMap[item.id] ||
                getRandomReferenceGradient(item.id || item.title);

              return (
                <article
                  key={item.id}
                  onClick={() => setSelectedProduct(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedProduct(item);
                    }
                  }}
                  className="group min-w-[78%] max-w-[78%] sm:min-w-[60%] sm:max-w-[60%] md:min-w-[46%] md:max-w-[46%] lg:min-w-[31.5%] lg:max-w-[31.5%] snap-center rounded-[1.75rem] p-3.5 md:p-4 bg-white/90 backdrop-blur-md border border-white shadow-[0_8px_30px_rgb(15,23,42,0.05)] hover:shadow-[0_14px_35px_rgb(15,23,42,0.09)] flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 cursor-pointer text-left"
                >
                  <div>
                    {/* Thumbnail Kartu: Selalu menampilkan gambar dari properti mediaUrl (100% terlihat) */}
                    <div className="relative h-40 md:h-48 w-full rounded-2xl bg-slate-200 overflow-hidden flex items-center justify-center">
                      {item.mediaUrl && (
                        <img
                          src={item.mediaUrl}
                          alt={item.title}
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover opacity-100 group-hover:scale-110 transition-transform duration-500"
                        />
                      )}

                      {/* Lapisan Hover Transparan */}
                      <div
                        className={`absolute inset-0 bg-gradient-to-br ${hoverGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center`}
                      >
                        <div
                          className="absolute inset-0 opacity-35"
                          style={{
                            backgroundImage:
                              "radial-gradient(rgba(255,255,255,0.9) 1.25px, transparent 1.25px)",
                            backgroundSize: "16px 16px",
                          }}
                        />

                        <IconComponent className="relative z-10 w-11 h-11 md:w-12 md:h-12 text-white/95 stroke-[1.75] scale-75 group-hover:scale-100 transition-transform duration-300 drop-shadow-sm" />
                      </div>

                      {/* Badge Preview di Kanan Bawah */}
                      <span className="absolute bottom-2.5 right-2.5 z-20 px-2.5 py-1 rounded-md bg-black/40 group-hover:bg-black/30 backdrop-blur-sm text-white text-[10px] md:text-[11px] font-semibold transition-colors">
                        Preview
                      </span>
                    </div>

                    {/* Pill Kategori Kecil */}
                    <div className="mt-3.5 md:mt-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[10px] md:text-[11px] font-bold border ${meta.badgeStyle}`}
                      >
                        {item.category}
                      </span>
                    </div>

                    {/* Judul & Deskripsi */}
                    <h3 className="mt-2.5 text-[15px] md:text-base font-extrabold text-slate-800 leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs md:text-[13px] text-slate-500 leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4.5. BAGIAN REVIEW PELANGGAN (TESTIMONI) */}
        <section
          className="relative z-10 mt-5 md:mt-8"
          aria-label="Review Pelanggan"
        >
          {/* Judul Pill Badge Glassmorphism */}
          <div className="px-6 md:px-0 mb-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/70 backdrop-blur-md border border-white/60 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-yellow-500" />
              </span>
              <span className="text-[11px] font-extrabold tracking-widest uppercase text-[#0c3c84]">
                REVIEW PELANGGAN
              </span>
            </div>
          </div>

          {/* Horizontal Scroll Kartu Testimoni */}
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:gap-6 px-6 md:px-1 pb-4 no-scrollbar scroll-smooth">
            {reviewsData.map((review) => {
              const ratingCount = Math.min(
                5,
                Math.max(1, Number(review.rating) || 5)
              );
              const showFallbackInitials =
                !hasValidUrl(review.avatarUrl) || failedAvatars[review.id];

              return (
                <article
                  key={review.id}
                  className="min-w-[85%] max-w-[85%] sm:min-w-[65%] sm:max-w-[65%] md:min-w-[46%] md:max-w-[46%] lg:min-w-[31.5%] lg:max-w-[31.5%] snap-center bg-white/70 backdrop-blur-md border border-white/50 shadow-sm rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:bg-white/85"
                >
                  <div>
                    {/* Bagian Atas: Foto Profil + Nama & Profesi */}
                    <div className="flex items-center gap-3.5">
                      {showFallbackInitials ? (
                        <div
                          aria-hidden="true"
                          className="shrink-0 w-12 h-12 rounded-full border-2 border-blue-100 bg-gradient-to-br from-[#0a3880] to-[#12a8e3] text-white text-sm font-extrabold flex items-center justify-center shadow-sm"
                        >
                          {getInitials(review.name)}
                        </div>
                      ) : (
                        <img
                          src={review.avatarUrl}
                          alt={review.name}
                          loading="lazy"
                          onError={() =>
                            setFailedAvatars((prev) => ({
                              ...prev,
                              [review.id]: true,
                            }))
                          }
                          className="shrink-0 w-12 h-12 rounded-full object-cover border-2 border-blue-100 bg-slate-100"
                        />
                      )}

                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-800 truncate">
                          {review.name}
                        </h3>
                        <p className="text-xs font-medium text-blue-600 truncate">
                          {review.profession}
                        </p>
                      </div>
                    </div>

                    {/* Bagian Tengah: Deretan 5 Bintang */}
                    <div
                      className="mt-3.5 flex items-center gap-1"
                      aria-label={`Rating ${ratingCount} dari 5 bintang`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${
                            idx < ratingCount
                              ? "text-yellow-400 fill-yellow-400"
                              : "text-slate-200 fill-slate-200"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Bagian Bawah: Komentar Pelanggan */}
                    <p className="mt-3 text-sm text-slate-600 italic leading-relaxed">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. BAGIAN KETENTUAN PEMESANAN (TOS) */}
        <section
          className="relative z-10 mt-4 md:mt-8 px-6 md:px-0"
          aria-label="Ketentuan Pemesanan"
        >
          <div className="rounded-[2rem] p-6 md:p-8 lg:p-9 bg-white/90 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(15,23,42,0.05)]">
            <div className="flex items-center gap-2.5 mb-5 md:mb-6">
              <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6 text-amber-400 stroke-[2.2]" />
              <h2 className="text-[15px] md:text-lg font-extrabold text-[#0a3880]">
                Ketentuan Pemesanan
              </h2>
            </div>

            <div className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-6">
              {TOS_ITEMS.map((tos) => {
                const TosIcon = tos.icon;
                return (
                  <div
                    key={tos.id}
                    className="flex items-start gap-3.5 lg:p-4 lg:rounded-2xl lg:bg-slate-50/70 lg:border lg:border-slate-100 lg:hover:bg-white lg:hover:shadow-sm transition-all"
                  >
                    <div
                      className={`shrink-0 w-10 h-10 md:w-11 md:h-11 rounded-xl border flex items-center justify-center ${tos.iconBg}`}
                    >
                      <TosIcon className="w-4 h-4 md:w-5 md:h-5 stroke-[2]" />
                    </div>

                    <div className="flex-1">
                      <h3 className="text-xs md:text-sm font-extrabold text-slate-800">
                        {tos.title}
                      </h3>
                      <p className="mt-1 text-[11.5px] md:text-xs text-slate-500 leading-relaxed">
                        {tos.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. FLOATING CALL TO ACTION (CTA) */}
        <div
          aria-label="Aksi Pemesanan"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-md px-8 pb-6 pt-3 bg-gradient-to-t from-slate-50 via-slate-50/90 to-transparent md:from-transparent md:via-transparent z-40 pointer-events-none"
        >
          <div className="relative pointer-events-auto">
            <div className="absolute -inset-1 rounded-full bg-yellow-400/35 blur-md animate-pulse" />
            <span className="absolute -top-0.5 right-3 z-20 w-3 h-3 rounded-full bg-white shadow-sm pointer-events-none" />

            <a
              href={`https://wa.me/6281282176578?text=${encodeURIComponent(
                "Halo Kak! Saya habis lihat portofolio di website dan tertarik mau pesan produk digital custom. Boleh diskusi dulu terkait ide, estimasi biaya, dan pengerjaannya?"
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-10 w-full py-3.5 md:py-4 px-6 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] hover:from-[#f59e0b] hover:to-[#d97706] active:scale-[0.99] text-slate-900 font-extrabold text-sm md:text-[15px] shadow-lg shadow-yellow-500/30 border-[3px] border-yellow-200/80 transition-all flex items-center justify-center gap-2.5"
            >
              <MessageCircle className="w-4 h-4 md:w-5 md:h-5 fill-slate-900 text-slate-900" />
              <span>Buat Pesanan</span>
            </a>
          </div>
        </div>

        {/* 7. MODAL POP-UP PREVIEW (Menampilkan video_produk YouTube tanpa audio, atau fallback ke mediaUrl jika video_produk kosong) */}
        {selectedProduct && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-product-title"
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/65 backdrop-blur-md overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-none bg-white/95 backdrop-blur-xl border border-white shadow-2xl transition-all"
            >
              {/* Tombol Tutup (X) */}
              <button
                type="button"
                aria-label="Tutup Pop Up"
                onClick={() => setSelectedProduct(null)}
                className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Area Media Pop-Up:
                  - Jika video_produk terisi link YouTube -> Tampilkan YouTube Embed Autoplay & Muted (Tanpa Audio)
                  - Jika preview_images terisi array gambar -> Tampilkan slider gambar otomatis terus-menerus
                  - Jika keduanya kosong -> Tampilkan gambar dari mediaUrl
              */}
              <div className="relative w-full aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
                {selectedYoutubeEmbedUrl ? (
                  <iframe
                    src={selectedYoutubeEmbedUrl}
                    title={selectedProduct.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : selectedPreviewImages.length > 0 ? (
                  <>
                    <div
                      className="flex w-full h-full transition-transform duration-500 ease-out"
                      style={{
                        transform: `translateX(-${modalSlideIndex * 100}%)`,
                      }}
                    >
                      {selectedPreviewImages.map((imgUrl, idx) => (
                        <img
                          key={idx}
                          src={imgUrl}
                          alt={`${selectedProduct.title} preview ${idx + 1}`}
                          className="w-full h-full object-cover shrink-0"
                        />
                      ))}
                    </div>

                    {selectedPreviewImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Gambar Sebelumnya"
                          onClick={() =>
                            setModalSlideIndex(
                              (prev) =>
                                (prev - 1 + selectedPreviewImages.length) %
                                selectedPreviewImages.length
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-900/50 hover:bg-slate-900/75 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Gambar Selanjutnya"
                          onClick={() =>
                            setModalSlideIndex(
                              (prev) => (prev + 1) % selectedPreviewImages.length
                            )
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-900/50 hover:bg-slate-900/75 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>

                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/45 backdrop-blur-sm">
                          {selectedPreviewImages.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              aria-label={`Slide ${idx + 1}`}
                              onClick={() => setModalSlideIndex(idx)}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                idx === modalSlideIndex
                                  ? "w-4 bg-yellow-400"
                                  : "w-1.5 bg-white/60 hover:bg-white"
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  selectedProduct.mediaUrl && (
                    <img
                      src={selectedProduct.mediaUrl}
                      alt={selectedProduct.title}
                      className="w-full h-full object-cover"
                    />
                  )
                )}
              </div>

              {/* Detail Konten Pop-Up */}
              <div className="p-6">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold border ${
                    (
                      CATEGORY_META[selectedProduct.category] || {
                        badgeStyle:
                          "bg-blue-50 text-blue-600 border-blue-200/80",
                      }
                    ).badgeStyle
                  }`}
                >
                  {selectedProduct.category}
                </span>

                <h3
                  id="modal-product-title"
                  className="mt-2.5 text-lg md:text-xl font-extrabold text-slate-800 leading-snug"
                >
                  {selectedProduct.title}
                </h3>

                <p className="mt-2 text-xs md:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {selectedProduct.description}
                </p>

                {/* Tombol "Lihat produk" HANYA muncul jika properti link_produk berisi URL & tidak kosong */}
                {hasValidUrl(selectedProduct.link_produk) && (
                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <a
                      href={selectedProduct.link_produk}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-5 rounded-xl bg-[#0a3880] hover:bg-[#082d66] active:scale-[0.99] text-white font-bold text-xs md:text-sm shadow-md shadow-blue-900/20 transition-all flex items-center justify-center gap-2"
                    >
                      <span>Lihat produk</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
