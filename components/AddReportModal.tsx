import React, { useState } from 'react';
import { analyzeIncidentReport } from '../services/geminiService';
import { Coordinates, IncidentReportInput, Category } from '../types';
import { Loader2, X, MapPin, Send } from 'lucide-react';

const CATEGORY_CHOICES = [
  {
    value: Category.SAFETY,
    label: 'Güvenlik Uyarısı',
    description: 'Riskli durumlar, dolandırıcılık, acil uyarılar'
  },
  {
    value: Category.TIP,
    label: 'Tavsiye',
    description: 'Olumlu deneyimler, öneriler, güvenli bölgeler'
  },
  {
    value: Category.OTHER,
    label: 'Diğer',
    description: 'Genel bilgi veya sınıflanamayan içerik'
  }
];

interface AddReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (report: IncidentReportInput) => Promise<void>;
  selectedLocation: Coordinates | null;
  currentUserLocation: Coordinates | null;
}

const AddReportModal: React.FC<AddReportModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  selectedLocation,
  currentUserLocation
}) => {
  const [text, setText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category>(Category.SAFETY);

  if (!isOpen) return null;

  const resolveLocation = (): Coordinates | null => {
    if (selectedLocation) return selectedLocation;

    if (manualLat && manualLng) {
      const lat = parseFloat(manualLat);
      const lng = parseFloat(manualLng);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        return { lat, lng };
      }
    }

    return null;
  };

  const handleSubmit = async () => {
    if (!text.trim()) {
      setFormError("Lütfen rapor detayını yazın.");
      return;
    }

    const location = resolveLocation();

    if (!location) {
      setFormError("Lütfen konum seçin veya koordinat girin.");
      return;
    }

    setFormError(null);
    setSubmitError(null);

    setIsAnalyzing(true);
    try {
      // 1. Use Gemini to extract tags/severity
      const analysis = await analyzeIncidentReport(text);

      // 2. Create report object
      const newReport: IncidentReportInput = {
        title: analysis.title,
        description: analysis.summary, // Use the cleaned up summary
        coordinates: location,
        severity: analysis.severity,
        category: selectedCategory,
        authorName: 'Anonim Gezgin'
      };

      await onSubmit(newReport);
      setText('');
      setManualLat('');
      setManualLng('');
      setSelectedCategory(Category.SAFETY);
      onClose();
    } catch (e) {
      console.error(e);
      setSubmitError("Rapor backend'e gönderilirken bir sorun oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsAnalyzing(false);
    }
  };
  const hasManualLocation = manualLat.trim() !== '' && manualLng.trim() !== '';
  const isSubmitDisabled = isAnalyzing || !text.trim() || (!selectedLocation && !hasManualLocation);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 border" style={{ borderColor: '#E2E8F0' }}>
        
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold" style={{ color: '#0F172A' }}>Olay Bildir</h2>
          <button onClick={onClose} className="p-2 hover:opacity-70 transition-opacity" style={{ color: '#334155' }}>
            <X size={20} />
          </button>
        </div>

        {!selectedLocation && (
           <div className="border p-3 rounded-lg mb-4 text-sm flex flex-col gap-2" style={{ backgroundColor: '#EFF6FF', borderColor: '#2563EB', color: '#1E40AF' }}>
              <div className="flex items-center gap-2">
                <MapPin size={16} />
                <span>Paylaşım için konum zorunludur. Haritadan bir nokta seçebilir veya koordinat girebilirsiniz.</span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <input
                  type="number"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="Latitude"
                  className="border rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 transition-all"
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A' }}
                />
                <input
                  type="number"
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  placeholder="Longitude"
                  className="border rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 transition-all"
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A' }}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (currentUserLocation) {
                      setManualLat(currentUserLocation.lat.toString());
                      setManualLng(currentUserLocation.lng.toString());
                    }
                  }}
                  disabled={!currentUserLocation}
                  className="text-xs font-semibold underline disabled:opacity-50 transition-opacity"
                  style={{ color: '#1E40AF' }}
                >
                  {currentUserLocation ? 'Mevcut konumumu kullan' : 'Konum bilgisi alınamadı'}
                </button>
              </div>
           </div>
        )}

        {(selectedLocation || (manualLat && manualLng)) && (
           <div className="border p-3 rounded-lg mb-4 text-xs flex items-center justify-between" style={{ backgroundColor: '#EFF6FF', borderColor: '#2563EB', color: '#1E40AF' }}>
              <span className="flex items-center gap-2">
                 <MapPin size={14} />
                 Konum Seçildi
              </span>
              {(() => {
                const latValue = selectedLocation?.lat ?? (manualLat ? parseFloat(manualLat) : NaN);
                const lngValue = selectedLocation?.lng ?? (manualLng ? parseFloat(manualLng) : NaN);
                const latText = Number.isFinite(latValue) ? latValue.toFixed(4) : '—';
                const lngText = Number.isFinite(lngValue) ? lngValue.toFixed(4) : '—';
                return (
              <span className="font-mono" style={{ color: '#2563EB' }}>
                {latText}, {lngText}
              </span>
                );
              })()}
           </div>
        )}

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ne yaşadınız? (Örn: Burada yankesiciler var, dikkatli olun...)"
          className="w-full h-32 border rounded-xl p-4 focus:ring-2 focus:border-transparent resize-none text-sm mb-4 transition-all"
          style={{ backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#0F172A' }}
        />

        {formError && (
          <div className="text-xs mb-3" style={{ color: '#DC2626' }}>{formError}</div>
        )}

        <div className="mb-4">
          <p className="text-xs font-semibold mb-2" style={{ color: '#334155' }}>Bu paylaşım neyle ilgili?</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {CATEGORY_CHOICES.map(choice => (
              <button
                key={choice.value}
                type="button"
                onClick={() => setSelectedCategory(choice.value)}
                className={`rounded-xl border p-3 text-left transition-all duration-300 ${
                  selectedCategory === choice.value
                    ? 'border-blue-500'
                    : 'hover:border-blue-300'
                }`}
                style={selectedCategory === choice.value
                  ? { backgroundColor: '#EFF6FF', borderColor: '#2563EB', color: '#1E40AF' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#334155' }
                }
              >
                <p className="text-sm font-semibold">{choice.label}</p>
                <p className="text-[11px]">{choice.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="border rounded-xl p-3 mb-4" style={{ backgroundColor: '#EFF6FF', borderColor: '#E2E8F0' }}>
          <p className="text-[11px] font-semibold mb-1" style={{ color: '#334155' }}>Canlı Önizleme</p>
          <p className="text-sm whitespace-pre-wrap min-h-[60px]" style={{ color: '#334155' }}>
            {text.trim() ? text : 'Henüz bir metin yazmadınız.'}
          </p>
        </div>

        {submitError && (
          <div className="text-xs mb-3" style={{ color: '#DC2626' }}>{submitError}</div>
        )}

        <button
          onClick={handleSubmit}
          disabled={isSubmitDisabled}
          className="w-full h-12 text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-all duration-300 shadow-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#2563EB' }}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              Analiz ediliyor...
            </>
          ) : (
            <>
              <Send size={18} />
              Raporu Gönder
            </>
          )}
        </button>
        
        <p className="text-xs text-center mt-4 font-medium" style={{ color: '#334155' }}>
          Metniniz yapay zeka tarafından analiz edilir ve şiddet seviyesi belirlenir.
        </p>
      </div>
    </div>
  );
};

export default AddReportModal;
