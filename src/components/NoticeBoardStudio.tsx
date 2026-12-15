import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Circle,
  Download,
  Eye,
  ImagePlus,
  Italic,
  Minus,
  Plus,
  Save,
  Send,
  Share2,
  Square,
  Trash2,
  Type,
  Underline,
} from 'lucide-react';
import { renderNoticeDesignToImage } from '../lib/cardRenderer';
import { createOrUpdatePost } from '../lib/firestoreApi';
import { compressImageFile, uploadCompressedDataUrl } from '../lib/media';
import { useApp } from '../context/AppContext';
import type { NoticeDesign, NoticeElement } from '../types/app';

const TEMPLATES: Array<{ id: string; label: string; design: NoticeDesign }> = [
  {
    id: 'public-notice',
    label: 'Public Notice',
    design: {
      templateId: 'public-notice',
      noticeType: 'Public Notice',
      aspectRatio: '3:4',
      bgColor: '#FFFFFF',
      bgGradientTo: '#EEF4FF',
      borderColor: '#0A3EC2',
      borderWidth: 10,
      eventDate: 'Date: 20 Dec 2026',
      location: 'Community Hall, City Center',
      contact: 'Contact: +91 98XXXXXXXX',
      organizer: 'Community Literary Forum',
      elements: [
        {
          id: 't1',
          type: 'text',
          x: 60,
          y: 55,
          width: 680,
          height: 60,
          text: 'आवश्यक सार्वजनिक सूचना · PUBLIC NOTICE',
          fontSize: 28,
          fontFamily: 'sans',
          fontWeight: 'bold',
          color: '#FFFFFF',
          bgColor: '#0A3EC2',
          borderRadius: 12,
          textAlign: 'center',
        },
        {
          id: 't2',
          type: 'text',
          x: 60,
          y: 145,
          width: 680,
          height: 90,
          text: 'वार्षिक साहित्य सम्मेलन एवं कवि गोष्ठी की सूचना',
          fontSize: 34,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0C1B3A',
          textAlign: 'center',
        },
        {
          id: 'd1',
          type: 'shape',
          shapeKind: 'divider',
          x: 200,
          y: 255,
          width: 400,
          height: 4,
          bgColor: '#0A3EC2',
        },
        {
          id: 't3',
          type: 'text',
          x: 70,
          y: 295,
          width: 660,
          height: 360,
          text: 'सभी लेखकों, कवियों एवं साहित्य प्रेमियों को सूचित किया जाता है कि इस रविवार संध्या 5 बजे स्थानीय सभागार में एक खुली काव्य गोष्ठी का आयोजन किया जा रहा है।\n\nइच्छुक रचनाकार अपनी मौलिक रचनाओं के साथ सादर आमंत्रित हैं।',
          fontSize: 25,
          fontFamily: 'serif',
          color: '#1E293B',
          textAlign: 'center',
        },
        {
          id: 't4',
          type: 'text',
          x: 70,
          y: 740,
          width: 660,
          height: 150,
          text: 'दिनांक: 20 दिसम्बर 2026 · समय: सायं 5:00 बजे\nस्थान: नगर साहित्य भवन\nसंपर्क: 98XXXXXXXX',
          fontSize: 22,
          fontFamily: 'sans',
          fontWeight: 'bold',
          color: '#0A3EC2',
          bgColor: '#E0EBFF',
          borderRadius: 14,
          textAlign: 'center',
        },
      ],
    },
  },
  {
    id: 'wedding-card',
    label: 'Wedding Invitation',
    design: {
      templateId: 'wedding-card',
      noticeType: 'Wedding Invitation',
      aspectRatio: '3:4',
      bgColor: '#FFFDF7',
      bgGradientTo: '#EEF4FF',
      borderColor: '#0A3EC2',
      borderWidth: 12,
      eventDate: '25 Feb 2027',
      location: 'Royal Heritage Garden',
      contact: 'RSVP: Family',
      organizer: 'Sharma & Verma Family',
      elements: [
        {
          id: 'w1',
          type: 'text',
          x: 100,
          y: 70,
          width: 600,
          height: 48,
          text: '॥ श्री गणेशाय नमः ॥',
          fontSize: 24,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0A3EC2',
          textAlign: 'center',
        },
        {
          id: 'w2',
          type: 'text',
          x: 80,
          y: 150,
          width: 640,
          height: 70,
          text: 'शुभ विवाह निमंत्रण · Wedding Invitation',
          fontSize: 32,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0C1B3A',
          textAlign: 'center',
        },
        {
          id: 'w3',
          type: 'text',
          x: 80,
          y: 260,
          width: 640,
          height: 140,
          text: 'आरव  संग  अनन्या\nAarav  &  Ananya',
          fontSize: 42,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0A3EC2',
          textAlign: 'center',
        },
        {
          id: 'w4',
          type: 'text',
          x: 80,
          y: 450,
          width: 640,
          height: 220,
          text: 'स्नेहिल निमंत्रण के साथ आप सपरिवार इस पावन परिणय उत्सव में पधारकर वर-वधू को आशीर्वाद प्रदान करें।',
          fontSize: 24,
          fontFamily: 'serif',
          color: '#334155',
          textAlign: 'center',
        },
        {
          id: 'w5',
          type: 'text',
          x: 90,
          y: 720,
          width: 620,
          height: 140,
          text: 'दिनांक: 25 फरवरी 2027 · सायं 7:00 बजे\nस्थान: रॉयल हेरिटेज गार्डन',
          fontSize: 22,
          fontFamily: 'sans',
          fontWeight: 'bold',
          color: '#FFFFFF',
          bgColor: '#0A3EC2',
          borderRadius: 16,
          textAlign: 'center',
        },
      ],
    },
  },
  {
    id: 'birthday-card',
    label: 'Birthday Card',
    design: {
      templateId: 'birthday-card',
      noticeType: 'Birthday Greeting',
      aspectRatio: '1:1',
      bgColor: '#0A3EC2',
      bgGradientTo: '#061D5C',
      borderColor: '#FFFFFF',
      borderWidth: 8,
      eventDate: 'Today',
      location: '',
      contact: '',
      organizer: '',
      elements: [
        {
          id: 'b1',
          type: 'shape',
          shapeKind: 'rect',
          x: 60,
          y: 60,
          width: 680,
          height: 680,
          bgColor: '#FFFFFF',
          borderRadius: 24,
        },
        {
          id: 'b2',
          type: 'text',
          x: 100,
          y: 120,
          width: 600,
          height: 80,
          text: 'जन्मदिन की हार्दिक शुभकामनाएँ!',
          fontSize: 36,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0A3EC2',
          textAlign: 'center',
        },
        {
          id: 'b3',
          type: 'text',
          x: 100,
          y: 250,
          width: 600,
          height: 260,
          text: 'हर सुबह आपके जीवन में नई रोशनी लाए,\nहर शब्द आपकी मुस्कान की कहानी सुनाए।\nHappy Birthday!',
          fontSize: 28,
          fontFamily: 'serif',
          color: '#0C1B3A',
          textAlign: 'center',
        },
        {
          id: 'b4',
          type: 'text',
          x: 160,
          y: 570,
          width: 480,
          height: 60,
          text: 'सस्नेह — आपका मित्र',
          fontSize: 22,
          fontFamily: 'sans',
          fontWeight: 'bold',
          color: '#FFFFFF',
          bgColor: '#0A3EC2',
          borderRadius: 12,
          textAlign: 'center',
        },
      ],
    },
  },
  {
    id: 'festival-greeting',
    label: 'Festival Greeting',
    design: {
      templateId: 'festival-greeting',
      noticeType: 'Festival Greeting',
      aspectRatio: '1:1',
      bgColor: '#EEF4FF',
      bgGradientTo: '#FFFFFF',
      borderColor: '#0A3EC2',
      borderWidth: 10,
      eventDate: '',
      location: '',
      contact: '',
      organizer: '',
      elements: [
        {
          id: 'f1',
          type: 'text',
          x: 80,
          y: 120,
          width: 640,
          height: 100,
          text: '✨ पावन पर्व की मंगलमय शुभकामनाएँ ✨',
          fontSize: 34,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0A3EC2',
          textAlign: 'center',
        },
        {
          id: 'f2',
          type: 'text',
          x: 90,
          y: 280,
          width: 620,
          height: 260,
          text: 'यह उत्सव आपके परिवार में सुख, शांति, समृद्धि और अनगिनत खुशियाँ लेकर आए।',
          fontSize: 28,
          fontFamily: 'serif',
          color: '#0C1B3A',
          textAlign: 'center',
        },
      ],
    },
  },
  {
    id: 'lost-found',
    label: 'Missing / Lost & Found',
    design: {
      templateId: 'lost-found',
      noticeType: 'Missing / Lost & Found',
      aspectRatio: '3:4',
      bgColor: '#FFFFFF',
      borderColor: '#DC2626',
      borderWidth: 10,
      eventDate: 'Since 12 Dec 2026',
      location: 'Near Railway Station',
      contact: 'Helpline: 98XXXXXXXX',
      organizer: 'Community Alert',
      elements: [
        {
          id: 'l1',
          type: 'text',
          x: 60,
          y: 55,
          width: 680,
          height: 65,
          text: 'गुमशुदा / खोया-पाया सूचना · MISSING / LOST',
          fontSize: 28,
          fontFamily: 'sans',
          fontWeight: 'bold',
          color: '#FFFFFF',
          bgColor: '#DC2626',
          borderRadius: 10,
          textAlign: 'center',
        },
        {
          id: 'l2',
          type: 'text',
          x: 70,
          y: 160,
          width: 660,
          height: 300,
          text: 'कृपया विवरण यहाँ लिखें (नाम / पहचान / खोए हुए दस्तावेज़ या वस्तु की जानकारी):\n\nअंतिम बार देखा गया स्थान: ...\nदिनांक एवं समय: ...',
          fontSize: 24,
          fontFamily: 'sans',
          color: '#0F172A',
          textAlign: 'left',
        },
        {
          id: 'l3',
          type: 'text',
          x: 70,
          y: 740,
          width: 660,
          height: 110,
          text: 'यदि कोई जानकारी मिले तो कृपया तुरंत संपर्क करें:\nमोबाइल: 98XXXXXXXX',
          fontSize: 24,
          fontFamily: 'sans',
          fontWeight: 'bold',
          color: '#991B1B',
          bgColor: '#FEE2E2',
          borderRadius: 12,
          textAlign: 'center',
        },
      ],
    },
  },
  {
    id: 'blank',
    label: 'Blank Canvas',
    design: {
      templateId: 'blank',
      noticeType: 'Custom Poster',
      aspectRatio: '3:4',
      bgColor: '#FFFFFF',
      borderColor: '#0A3EC2',
      borderWidth: 6,
      eventDate: '',
      location: '',
      contact: '',
      organizer: '',
      elements: [
        {
          id: 'bl1',
          type: 'text',
          x: 100,
          y: 160,
          width: 600,
          height: 90,
          text: 'अपना शीर्षक यहाँ लिखें',
          fontSize: 34,
          fontFamily: 'serif',
          fontWeight: 'bold',
          color: '#0C1B3A',
          textAlign: 'center',
        },
      ],
    },
  },
];

const NOTICE_DRAFTS_KEY = 'lks_notice_drafts_v1';

export const NoticeBoardStudio: React.FC = () => {
  const { profile, setAuthModalOpen, setActiveTab, refreshProfile, showToast } = useApp();
  const [design, setDesign] = useState<NoticeDesign>(() => structuredClone(TEMPLATES[0].design));
  const [selectedId, setSelectedId] = useState<string | null>(TEMPLATES[0].design.elements[0].id);
  const [caption, setCaption] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);

  const selectedEl = design.elements.find((el) => el.id === selectedId) || null;
  const baseH = design.aspectRatio === '1:1' ? 800 : design.aspectRatio === '4:3' ? 600 : 1066;

  const updateElement = (id: string, patch: Partial<NoticeElement>) => {
    setDesign((prev) => ({
      ...prev,
      elements: prev.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    }));
  };

  const addTextBox = () => {
    const id = `txt_${Date.now()}`;
    const el: NoticeElement = {
      id,
      type: 'text',
      x: 100,
      y: 380,
      width: 600,
      height: 90,
      text: 'नया टेक्स्ट · New Text',
      fontSize: 26,
      fontFamily: 'serif',
      fontWeight: 'normal',
      color: '#0C1B3A',
      textAlign: 'center',
    };
    setDesign((prev) => ({ ...prev, elements: [...prev.elements, el] }));
    setSelectedId(id);
  };

  const addShape = (shapeKind: 'rect' | 'circle' | 'divider') => {
    const id = `shp_${Date.now()}`;
    const el: NoticeElement = {
      id,
      type: 'shape',
      shapeKind,
      x: 160,
      y: 340,
      width: shapeKind === 'circle' ? 140 : 480,
      height: shapeKind === 'circle' ? 140 : shapeKind === 'divider' ? 5 : 140,
      bgColor: shapeKind === 'divider' ? '#0A3EC2' : '#EEF4FF',
      borderColor: shapeKind === 'divider' ? undefined : '#0A3EC2',
      borderRadius: 16,
    };
    setDesign((prev) => ({ ...prev, elements: [...prev.elements, el] }));
    setSelectedId(id);
  };

  const handleAddImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl } = await compressImageFile(file, 800, 0.85);
      const id = `img_${Date.now()}`;
      const el: NoticeElement = {
        id,
        type: 'image',
        x: 220,
        y: 220,
        width: 360,
        height: 240,
        imageSrc: dataUrl,
        borderRadius: 14,
      };
      setDesign((prev) => ({ ...prev, elements: [...prev.elements, el] }));
      setSelectedId(id);
    } catch {
      showToast('Could not add image to canvas.', 'error');
    }
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent, el: NoticeElement) => {
    e.stopPropagation();
    setSelectedId(el.id);
    dragRef.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !canvasBoxRef.current) return;
    const rect = canvasBoxRef.current.getBoundingClientRect();
    const scaleX = 800 / rect.width;
    const scaleY = baseH / rect.height;
    const dx = (e.clientX - dragRef.current.startX) * scaleX;
    const dy = (e.clientY - dragRef.current.startY) * scaleY;
    updateElement(dragRef.current.id, {
      x: Math.round(Math.max(0, Math.min(760, dragRef.current.origX + dx))),
      y: Math.round(Math.max(0, Math.min(baseH - 40, dragRef.current.origY + dy))),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleSaveDraft = () => {
    try {
      const existing = JSON.parse(localStorage.getItem(NOTICE_DRAFTS_KEY) || '[]');
      const next = [{ ...design, id: `nd_${Date.now()}` }, ...existing].slice(0, 10);
      localStorage.setItem(NOTICE_DRAFTS_KEY, JSON.stringify(next));
      showToast('Design saved locally as draft!', 'success');
    } catch {
      showToast('Could not save draft.', 'error');
    }
  };

  const handleExport = async (format: 'image/png' | 'image/jpeg') => {
    try {
      const dataUrl = await renderNoticeDesignToImage(design, format);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `lafzon_notice_${Date.now()}.${format === 'image/png' ? 'png' : 'jpg'}`;
      a.click();
      showToast(`Downloaded as ${format === 'image/png' ? 'PNG' : 'JPG'}!`, 'success');
    } catch {
      showToast('Could not export design image.', 'error');
    }
  };

  const handleShareDesign = async () => {
    try {
      const dataUrl = await renderNoticeDesignToImage(design, 'image/png');
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `lafzon_notice_${Date.now()}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: design.noticeType,
          text: 'Created on लफ़्ज़ों का सफ़र Notice Board',
        });
      } else {
        await handleExport('image/png');
      }
    } catch {
      // User cancelled or unsupported
    }
  };

  const handlePublishNotice = async () => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    setPublishing(true);
    try {
      const dataUrl = await renderNoticeDesignToImage(design, 'image/jpeg');
      const mediaRef = await uploadCompressedDataUrl(profile.uid, dataUrl, 'image/jpeg');
      const textSummary =
        caption.trim() ||
        design.elements
          .filter((e) => e.text)
          .map((e) => e.text)
          .join('\n')
          .slice(0, 1200);

      await createOrUpdatePost(profile, {
        category: 'Notices',
        title: `${design.noticeType}${design.organizer ? ` · ${design.organizer}` : ''}`,
        content: textSummary,
        language: 'mixed',
        mediaIds: [mediaRef],
        isDraft: false,
        isNotice: true,
        noticeMeta: {
          noticeType: design.noticeType,
          templateId: design.templateId,
          eventDate: design.eventDate,
          location: design.location,
          contact: design.contact,
          organizer: design.organizer,
          aspectRatio: design.aspectRatio,
          disclaimerShown: true,
        },
      });
      await refreshProfile();
      showToast('Published notice to Notice Board & Profile!', 'success');
      setActiveTab('home');
    } catch {
      showToast('Could not publish notice.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0C1B3A] dark:text-white font-literary">
            Notice Board &amp; Card Designer
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Create public notices, event invitations, wedding &amp; birthday cards, festival greetings, and awareness posters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSaveDraft}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <button
            onClick={async () => setPreviewUrl(await renderNoticeDesignToImage(design, 'image/png'))}
            className="px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
          <button
            onClick={() => handleExport('image/png')}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
          <button
            onClick={() => handleExport('image/jpeg')}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> JPG
          </button>
          <button
            onClick={handleShareDesign}
            className="px-3 py-2 rounded-xl border border-[#0A3EC2] text-[#0A3EC2] dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
          <button
            onClick={handlePublishNotice}
            disabled={publishing}
            className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold hover:bg-[#08329E] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {publishing ? 'Publishing...' : 'Publish to Feed'}
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            onClick={() => {
              const cloned = structuredClone(tpl.design);
              setDesign(cloned);
              setSelectedId(cloned.elements[0]?.id || null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              design.templateId === tpl.id
                ? 'bg-[#0A3EC2] text-white'
                : 'bg-white dark:bg-[#0F1E3E] text-slate-700 dark:text-slate-300 border border-blue-100 dark:border-blue-900/50 hover:bg-blue-50'
            }`}
          >
            {tpl.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Drag & Resize Canvas */}
        <div className="lg:col-span-7 rounded-2xl bg-slate-100 dark:bg-[#081226] border border-blue-100 dark:border-blue-900/50 p-4 flex flex-col items-center">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5">
              <button
                onClick={addTextBox}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0F1E3E] text-xs font-semibold text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
              >
                <Type className="w-3.5 h-3.5 text-[#0A3EC2]" /> + Text
              </button>
              <button
                onClick={() => addShape('rect')}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0F1E3E] text-xs font-semibold text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
              >
                <Square className="w-3.5 h-3.5 text-[#0A3EC2]" /> Box
              </button>
              <button
                onClick={() => addShape('circle')}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0F1E3E] text-xs font-semibold text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
              >
                <Circle className="w-3.5 h-3.5 text-[#0A3EC2]" /> Circle
              </button>
              <button
                onClick={() => addShape('divider')}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0F1E3E] text-xs font-semibold text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1"
              >
                <Minus className="w-3.5 h-3.5 text-[#0A3EC2]" /> Line
              </button>
              <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0F1E3E] text-xs font-semibold text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1">
                <ImagePlus className="w-3.5 h-3.5 text-[#0A3EC2]" /> Image/Logo
                <input type="file" accept="image/*" onChange={handleAddImage} className="hidden" />
              </label>
            </div>

            <div className="flex items-center gap-1 bg-white dark:bg-[#0F1E3E] rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
              {(['3:4', '1:1', '4:3'] as const).map((ratio) => (
                <button
                  key={ratio}
                  onClick={() => setDesign((d) => ({ ...d, aspectRatio: ratio }))}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold ${
                    design.aspectRatio === ratio ? 'bg-[#0A3EC2] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          {/* Scaled Interactive Canvas Stage */}
          <div
            ref={canvasBoxRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onClick={() => setSelectedId(null)}
            style={{
              aspectRatio: design.aspectRatio.replace(':', ' / '),
              background: design.bgGradientTo
                ? `linear-gradient(135deg, ${design.bgColor}, ${design.bgGradientTo})`
                : design.bgColor,
              border: `${Math.max(0, design.borderWidth)}px solid ${design.borderColor}`,
            }}
            className="relative w-full max-w-[460px] rounded-xl shadow-lg overflow-hidden select-none touch-none"
          >
            {design.elements.map((el) => {
              const isSelected = el.id === selectedId;
              const style: React.CSSProperties = {
                left: `${(el.x / 800) * 100}%`,
                top: `${(el.y / baseH) * 100}%`,
                width: `${(el.width / 800) * 100}%`,
                height: `${(el.height / baseH) * 100}%`,
                opacity: el.opacity ?? 1,
                borderRadius:
                  el.shapeKind === 'circle' ? '9999px' : `${el.borderRadius ?? 8}px`,
                backgroundColor: el.bgColor,
                border: el.borderColor ? `2px solid ${el.borderColor}` : undefined,
              };

              return (
                <div
                  key={el.id}
                  onPointerDown={(e) => handlePointerDown(e, el)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(el.id);
                  }}
                  style={style}
                  className={`absolute cursor-move transition-shadow ${
                    isSelected ? 'ring-2 ring-[#0A3EC2] ring-offset-1 z-10' : 'hover:ring-1 hover:ring-blue-300'
                  }`}
                >
                  {el.type === 'image' && el.imageSrc && (
                    <img
                      src={el.imageSrc}
                      alt="Notice graphic"
                      className="w-full h-full object-cover pointer-events-none"
                      style={{ borderRadius: `${el.borderRadius ?? 8}px` }}
                    />
                  )}
                  {(el.type === 'text' || el.type === 'badge') && (
                    <div
                      style={{
                        color: el.color || '#0C1B3A',
                        fontWeight: el.fontWeight || 'normal',
                        fontStyle: el.fontStyle || 'normal',
                        textDecoration: el.textDecoration || 'none',
                        textAlign: el.textAlign || 'center',
                        fontSize: `${Math.max(9, Math.round((el.fontSize || 24) * 0.54))}px`,
                        fontFamily:
                          el.fontFamily === 'serif'
                            ? 'var(--font-literary)'
                            : el.fontFamily === 'mono'
                              ? 'monospace'
                              : 'var(--font-sans)',
                      }}
                      className="w-full h-full p-1.5 whitespace-pre-wrap leading-snug overflow-hidden pointer-events-none"
                    >
                      {el.text}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="absolute bottom-0 inset-x-0 bg-slate-900/75 text-white text-[9px] text-center py-1 px-2 pointer-events-none">
              Community-Created Notice · Lafzon Ka Safar (Not an Official Gov Order)
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Drag any element directly on the canvas to reposition it.
          </p>
        </div>

        {/* Inspector Panel */}
        <div className="lg:col-span-5 space-y-4">
          {selectedEl ? (
            <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
                  Edit Selected Element
                </h3>
                <button
                  onClick={() => {
                    setDesign((d) => ({
                      ...d,
                      elements: d.elements.filter((item) => item.id !== selectedEl.id),
                    }));
                    setSelectedId(null);
                  }}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {(selectedEl.type === 'text' || selectedEl.type === 'badge') && (
                <>
                  <textarea
                    value={selectedEl.text || ''}
                    onChange={(e) => updateElement(selectedEl.id, { text: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() =>
                        updateElement(selectedEl.id, {
                          fontWeight: selectedEl.fontWeight === 'bold' ? 'normal' : 'bold',
                        })
                      }
                      className={`p-2 rounded-lg border ${
                        selectedEl.fontWeight === 'bold'
                          ? 'bg-[#0A3EC2] text-white border-[#0A3EC2]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        updateElement(selectedEl.id, {
                          fontStyle: selectedEl.fontStyle === 'italic' ? 'normal' : 'italic',
                        })
                      }
                      className={`p-2 rounded-lg border ${
                        selectedEl.fontStyle === 'italic'
                          ? 'bg-[#0A3EC2] text-white border-[#0A3EC2]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        updateElement(selectedEl.id, {
                          textDecoration:
                            selectedEl.textDecoration === 'underline' ? 'none' : 'underline',
                        })
                      }
                      className={`p-2 rounded-lg border ${
                        selectedEl.textDecoration === 'underline'
                          ? 'bg-[#0A3EC2] text-white border-[#0A3EC2]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Underline className="w-4 h-4" />
                    </button>

                    <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

                    {(['left', 'center', 'right'] as const).map((al) => {
                      const Icon =
                        al === 'left' ? AlignLeft : al === 'center' ? AlignCenter : AlignRight;
                      return (
                        <button
                          key={al}
                          onClick={() => updateElement(selectedEl.id, { textAlign: al })}
                          className={`p-2 rounded-lg border ${
                            selectedEl.textAlign === al
                              ? 'bg-[#0A3EC2] text-white border-[#0A3EC2]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <label className="block">
                      Font Style
                      <select
                        value={selectedEl.fontFamily || 'sans'}
                        onChange={(e) =>
                          updateElement(selectedEl.id, {
                            fontFamily: e.target.value as 'sans' | 'serif' | 'mono',
                          })
                        }
                        className="mt-1 w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
                      >
                        <option value="sans">Modern Sans (Hindi/Eng)</option>
                        <option value="serif">Literary Serif</option>
                        <option value="mono">Monospace</option>
                      </select>
                    </label>
                    <label className="block">
                      Font Size ({selectedEl.fontSize || 24}px)
                      <input
                        type="range"
                        min={14}
                        max={64}
                        value={selectedEl.fontSize || 24}
                        onChange={(e) =>
                          updateElement(selectedEl.id, { fontSize: Number(e.target.value) })
                        }
                        className="mt-2 w-full accent-[#0A3EC2]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span>Text Color</span>
                      <input
                        type="color"
                        value={selectedEl.color || '#0C1B3A'}
                        onChange={(e) => updateElement(selectedEl.id, { color: e.target.value })}
                      />
                    </label>
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span>Box Fill</span>
                      <input
                        type="color"
                        value={selectedEl.bgColor || '#FFFFFF'}
                        onChange={(e) => updateElement(selectedEl.id, { bgColor: e.target.value })}
                      />
                    </label>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="block">
                  Width ({selectedEl.width})
                  <input
                    type="range"
                    min={40}
                    max={760}
                    value={selectedEl.width}
                    onChange={(e) =>
                      updateElement(selectedEl.id, { width: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-[#0A3EC2]"
                  />
                </label>
                <label className="block">
                  Height ({selectedEl.height})
                  <input
                    type="range"
                    min={4}
                    max={800}
                    value={selectedEl.height}
                    onChange={(e) =>
                      updateElement(selectedEl.id, { height: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-[#0A3EC2]"
                  />
                </label>
              </div>
            </div>
          ) : null}

          {/* Canvas Theme & Event Metadata */}
          <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
              Canvas Style &amp; Notice Details
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                Bg Start
                <input
                  type="color"
                  value={design.bgColor}
                  onChange={(e) => setDesign((d) => ({ ...d, bgColor: e.target.value }))}
                  className="w-full h-9 rounded-lg cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-1">
                Bg End
                <input
                  type="color"
                  value={design.bgGradientTo || design.bgColor}
                  onChange={(e) => setDesign((d) => ({ ...d, bgGradientTo: e.target.value }))}
                  className="w-full h-9 rounded-lg cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-1">
                Border Color
                <input
                  type="color"
                  value={design.borderColor}
                  onChange={(e) => setDesign((d) => ({ ...d, borderColor: e.target.value }))}
                  className="w-full h-9 rounded-lg cursor-pointer"
                />
              </label>
            </div>

            <label className="block">
              Border Thickness ({design.borderWidth}px)
              <input
                type="range"
                min={0}
                max={24}
                value={design.borderWidth}
                onChange={(e) => setDesign((d) => ({ ...d, borderWidth: Number(e.target.value) }))}
                className="mt-1 w-full accent-[#0A3EC2]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <input
                type="text"
                value={design.noticeType}
                onChange={(e) => setDesign((d) => ({ ...d, noticeType: e.target.value }))}
                placeholder="Notice Type"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
              <input
                type="text"
                value={design.eventDate}
                onChange={(e) => setDesign((d) => ({ ...d, eventDate: e.target.value }))}
                placeholder="Date & Time"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
              <input
                type="text"
                value={design.location}
                onChange={(e) => setDesign((d) => ({ ...d, location: e.target.value }))}
                placeholder="Location"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
              <input
                type="text"
                value={design.contact}
                onChange={(e) => setDesign((d) => ({ ...d, contact: e.target.value }))}
                placeholder="Contact Info"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const summary = [
                  design.eventDate,
                  design.location,
                  design.contact,
                  design.organizer,
                ]
                  .filter(Boolean)
                  .join(' · ');
                if (!summary) return;
                const id = `meta_${Date.now()}`;
                setDesign((d) => ({
                  ...d,
                  elements: [
                    ...d.elements,
                    {
                      id,
                      type: 'text',
                      x: 60,
                      y: baseH - 130,
                      width: 680,
                      height: 60,
                      text: summary,
                      fontSize: 20,
                      fontFamily: 'sans',
                      fontWeight: 'bold',
                      color: '#0A3EC2',
                      bgColor: '#EEF4FF',
                      borderRadius: 10,
                      textAlign: 'center',
                    },
                  ],
                }));
                setSelectedId(id);
              }}
              className="w-full py-2 rounded-xl border border-blue-200 dark:border-blue-800 text-[#0A3EC2] dark:text-blue-300 font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50 inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Insert Date / Location / Contact Box
            </button>

            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={2}
              placeholder="Optional caption when publishing to your profile & feed..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
            />
          </div>
        </div>
      </div>

      {/* Rendered Export Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-white dark:bg-[#0F1E3E] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={previewUrl} alt="Rendered Notice Preview" className="w-full rounded-xl" />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPreviewUrl(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Close
              </button>
              <button
                onClick={() => handleExport('image/png')}
                className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold"
              >
                Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
