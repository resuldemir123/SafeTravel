import { Bot, MapPin, Navigation, Phone, Plus, Send, ShieldAlert, ZoomIn, ZoomOut } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import AddReportModal from './components/AddReportModal';
import MapView, { MapViewRef } from './components/MapView';
import { CATEGORY_LABELS, INITIAL_COORDINATES, MOCK_REPORTS } from './constants';
import { createReport, fetchReports, fetchStats } from './services/api';
import { askTravelAssistant } from './services/geminiService';
import { ChatMessage, Coordinates, IncidentReport, IncidentReportInput } from './types';

const EMERGENCY_CONTACTS = [
  {
    id: 'police',
    label: 'Polis',
    number: '155',
    description: 'Doğrudan polis hattı',
    color: 'bg-blue-600',
  },
  {
    id: 'health',
    label: 'Sağlık',
    number: '112',
    description: 'Ambulans / hastane',
    color: 'bg-emerald-600',
  },
  {
    id: 'fire',
    label: 'İtfaiye',
    number: '110',
    description: 'Yangın ihbar hattı',
    color: 'bg-red-600',
  },
];

const App: React.FC = () => {
  // State
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [isReportsLoading, setIsReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<Coordinates>(INITIAL_COORDINATES);
  const [selectedLocation, setSelectedLocation] = useState<Coordinates | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true); // Chatbot varsayılan olarak açık
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: '0', role: 'model', text: 'Merhaba! Ben seyahat asistanınızım. Acil durum numaralarına ihtiyacınız var mı veya güvenlikle ilgili bir sorunuz var mı?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'24h' | '7d' | '30d' | null>('7d');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const mapViewRef = useRef<MapViewRef>(null);

  // Function to handle geolocation refresh
  const handleRefreshLocation = useCallback(() => {
    if (navigator.geolocation) {
      const options = {
        enableHighAccuracy: true, // Daha yüksek doğruluk için
        timeout: 10000, // 10 saniye timeout
        maximumAge: 0 // Cache'lenmiş konumu kullanma, her zaman yeni konum al
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(newLocation);
          console.log("Konum başarıyla alındı:", newLocation);
        },
        (error) => {
          console.warn("Konum alınamadı:", error);
          // Hata durumunda kullanıcıya bilgi ver ama mevcut konumu koru
          if (error.code === error.PERMISSION_DENIED) {
            console.warn("Konum izni reddedildi");
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            console.warn("Konum bilgisi mevcut değil");
          } else if (error.code === error.TIMEOUT) {
            console.warn("Konum alma zaman aşımına uğradı");
          }
        },
        options
      );
    } else {
      console.warn("Tarayıcı geolocation API'sini desteklemiyor");
    }
  }, []);

  useEffect(() => {
    const loadReports = async () => {
      try {
        setIsReportsLoading(true);
        const data = await fetchReports(timeFilter || undefined);
        setReports(data);
        
        // İstatistikleri yükle
        if (timeFilter) {
          const statsData = await fetchStats(timeFilter);
          setStats(statsData);
        }
      } catch (error) {
        console.error("Backend raporları alınamadı:", error);
        setReportsError("Sunucuya ulaşılamadı, örnek veriler gösteriliyor.");
        setReports(MOCK_REPORTS);
      } finally {
        setIsReportsLoading(false);
      }
    };

    loadReports();
  }, [timeFilter]);

  // Get User Geolocation on mount and watch for changes
  useEffect(() => {
    if (!navigator.geolocation) {
      console.warn("Tarayıcı geolocation API'sini desteklemiyor");
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    // İlk konumu al
    handleRefreshLocation();

    // Konum değişikliklerini izle (daha doğru konum için)
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setUserLocation(newLocation);
        console.log("Konum güncellendi:", newLocation);
      },
      (error) => {
        // WatchPosition hatalarını sessizce yok say, getCurrentPosition hataları zaten handle ediliyor
        console.debug("Konum izleme hatası:", error);
      },
      options
    );

    // Cleanup: component unmount olduğunda watchPosition'ı durdur
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [handleRefreshLocation]);

  // Handlers
  const handleMapClick = useCallback((coords: Coordinates) => {
    setSelectedLocation(coords);
    setIsModalOpen(true);
  }, []);

  const handleAddReport = async (report: IncidentReportInput) => {
    const saved = await createReport(report);
    setReports(prev => [saved, ...prev]);
    setSelectedLocation(null);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatLoading(true);

    const response = await askTravelAssistant(userMsg.text, userLocation);

    const modelMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: response.text,
      isGrounding: response.groundingLinks.length > 0,
      groundingLinks: response.groundingLinks
    };

    setChatMessages(prev => [...prev, modelMsg]);
    setIsChatLoading(false);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden flex flex-col" style={{ backgroundColor: '#F8FAFC' }}>
      
      {/* --- Top Bar (Emergency) --- */}
      <header className="bg-white border-b z-20 px-6 py-4 flex items-center justify-between shadow-md" style={{ borderColor: '#E2E8F0' }}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-md text-white" style={{ backgroundColor: '#2563EB' }}>
            <ShieldAlert size={22} />
          </div>
          <div>
            <h1 className="font-semibold text-base sm:text-lg tracking-tight" style={{ color: '#0F172A' }}>Güvenli Seyahat Platformu</h1>
            <p className="text-xs font-medium" style={{ color: '#334155' }}>Türkiye Seyahat Güvenlik Sistemi</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap justify-end">
          {EMERGENCY_CONTACTS.map((contact) => (
            <a
              key={contact.id}
              href={`tel:${contact.number}`}
              className={`${contact.color} text-white px-4 py-2.5 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 flex items-center gap-2.5 min-w-[120px] border border-white/20`}
              aria-label={`${contact.label} hattını ara`}
            >
              <Phone size={18} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider">{contact.label}</p>
                <p className="text-base font-bold leading-tight">{contact.number}</p>
              </div>
            </a>
          ))}
        </div>
      </header>

      {/* --- Main Map Area --- */}
      <div className="flex-1 relative z-0 flex overflow-hidden">
        {/* Map Container */}
        <div className="flex-1 relative min-w-0">
          <MapView 
            ref={mapViewRef}
            center={userLocation} 
            reports={reports} 
            onMapClick={handleMapClick}
            userLocation={userLocation}
            timeFilter={timeFilter}
            showHeatmap={showHeatmap}
          />
          
          {/* Map Controls Overlay - Sağ Üst */}
          <div className="absolute top-4 z-[400] flex flex-col gap-2" style={{ width: '160px', right: 'calc(384px + 16px)' }}>
            {/* Zaman Filtresi */}
            <div className="bg-white rounded-lg shadow-lg border" style={{ borderColor: '#E2E8F0' }}>
              <div className="px-3 py-2 border-b" style={{ borderColor: '#E2E8F0' }}>
                <div className="text-xs font-semibold" style={{ color: '#334155' }}>Zaman</div>
              </div>
              <div className="p-2">
                <div className="flex gap-1 mb-1">
                  {(['24h', '7d', '30d'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setTimeFilter(filter === timeFilter ? null : filter)}
                      className="flex-1 px-2 py-1.5 text-[10px] rounded transition-all font-medium"
                      style={
                        timeFilter === filter
                          ? { backgroundColor: '#2563EB', color: '#FFFFFF' }
                          : { backgroundColor: '#F8FAFC', color: '#334155' }
                      }
                    >
                      {filter === '24h' ? '24s' : filter === '7d' ? '7g' : '30g'}
                    </button>
                  ))}
                </div>
                {timeFilter && (
                  <button
                    onClick={() => setTimeFilter(null)}
                    className="w-full px-2 py-1.5 text-[10px] rounded font-medium"
                    style={{ backgroundColor: '#F8FAFC', color: '#334155' }}
                  >
                    Tümü
                  </button>
                )}
                {/* İstatistikler - Zaman Filtresinin İçinde */}
                {stats && timeFilter && (
                  <div className="mt-2 pt-2 border-t" style={{ borderColor: '#E2E8F0' }}>
                    <div className="text-[10px] font-semibold mb-1" style={{ color: '#0F172A' }}>
                      {timeFilter === '24h' ? '24s' : timeFilter === '7d' ? '7g' : '30g'}
                    </div>
                    <div className="space-y-0.5 text-[10px]">
                      <div className="flex justify-between">
                        <span style={{ color: '#334155' }}>Toplam:</span>
                        <span className="font-semibold" style={{ color: '#2563EB' }}>{stats.total_reports}</span>
                      </div>
                      {stats.high_severity_count > 0 && (
                        <div className="flex justify-between">
                          <span style={{ color: '#334155' }}>Yüksek:</span>
                          <span className="font-semibold" style={{ color: '#DC2626' }}>{stats.high_severity_count}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Heatmap Toggle */}
            <button
              onClick={() => setShowHeatmap(!showHeatmap)}
              className="bg-white rounded-lg shadow-lg border px-3 py-2.5 transition-all hover:opacity-90 flex items-center justify-center gap-2"
              style={{ 
                borderColor: '#E2E8F0',
                backgroundColor: showHeatmap ? '#2563EB' : '#FFFFFF',
                color: showHeatmap ? '#FFFFFF' : '#334155'
              }}
              title="Risk Yoğunluğu Haritası"
            >
              <span className="text-sm">🔥</span>
              <span className="text-xs font-semibold">Heatmap</span>
            </button>
          </div>
          
          {/* Map Controls Overlay - Sağ Alt (Sağ Panelin Dışında) */}
          <div className="absolute bottom-4 flex flex-col gap-2 z-[400]" style={{ right: 'calc(384px + 16px)' }}>
            {/* Zoom Kontrolleri */}
            <div className="bg-white rounded-lg shadow-lg border overflow-hidden" style={{ borderColor: '#E2E8F0' }}>
              <button 
                onClick={() => {
                  mapViewRef.current?.zoomIn();
                }}
                className="w-full p-2 border-b transition-all hover:opacity-90 active:scale-95 flex items-center justify-center"
                style={{ color: '#334155', borderColor: '#E2E8F0' }}
                title="Yakınlaştır"
              >
                <ZoomIn size={20} />
              </button>
              <button 
                onClick={() => {
                  mapViewRef.current?.zoomOut();
                }}
                className="w-full p-2 transition-all hover:opacity-90 active:scale-95 flex items-center justify-center"
                style={{ color: '#334155' }}
                title="Uzaklaştır"
              >
                <ZoomOut size={20} />
              </button>
            </div>
            
            {/* Diğer Kontroller */}
            <button 
              onClick={handleRefreshLocation}
              className="bg-white p-3 rounded-full shadow-lg border transition-all duration-300 hover:opacity-90 active:scale-95"
              style={{ color: '#334155', borderColor: '#E2E8F0' }}
              title="Konumumu Güncelle"
            >
              <Navigation size={24} />
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="p-4 rounded-full shadow-xl text-white hover:opacity-90 active:scale-95 transition-all duration-300"
              style={{ backgroundColor: '#2563EB' }}
            >
              <Plus size={28} />
            </button>
          </div>
        </div>

        {/* Sağ Panel - Uyarılar ve Chatbot (Sabit Genişlik, Taşma Yok) */}
        <div className="w-96 flex flex-col border-l shadow-xl flex-shrink-0" style={{ borderColor: '#E2E8F0', backgroundColor: '#FFFFFF', minWidth: '384px', maxWidth: '384px' }}>
          {/* Üst Panel - Yer Alan Uyarılar */}
          <div className="flex-1 flex flex-col min-h-0 border-b" style={{ borderColor: '#E2E8F0' }}>
            <div className="px-4 py-3 border-b flex justify-between items-center" style={{ borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' }}>
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-wide" style={{ color: '#0F172A' }}>Yer Alan Uyarılar</h3>
                <p className="text-xs mt-0.5" style={{ color: '#334155' }}>{reports.length} kayıt</p>
              </div>
            </div>
            {reportsError && (
              <div className="px-4 py-2 text-xs border-b font-medium" style={{ color: '#B45309', borderColor: '#FDE68A', backgroundColor: '#FFFBEB' }}>
                ⚠ {reportsError}
              </div>
            )}
            <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: '#E2E8F0' }}>
              {isReportsLoading && (
                <div className="p-6 text-xs text-center font-medium" style={{ color: '#334155' }}>Raporlar yükleniyor...</div>
              )}
              {!isReportsLoading && reports.length === 0 && (
                <div className="p-6 text-xs text-center font-medium" style={{ color: '#334155' }}>Henüz bir rapor bulunmuyor.</div>
              )}
              {!isReportsLoading && reports.map(report => (
                <div key={report.id} className="p-4 hover:opacity-90 transition-opacity border-l-4 border-l-transparent hover:border-l" style={{ backgroundColor: '#FFFFFF', borderLeftColor: 'transparent' }}
                  onMouseEnter={(e) => e.currentTarget.style.borderLeftColor = '#2563EB'}
                  onMouseLeave={(e) => e.currentTarget.style.borderLeftColor = 'transparent'}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-sm leading-tight flex-1" style={{ color: '#0F172A' }}>{report.title}</h4>
                    <span className="px-2 py-1 text-[10px] font-bold rounded border uppercase tracking-wide ml-2 flex-shrink-0"
                      style={
                        report.severity === 'HIGH' 
                          ? { backgroundColor: '#FEE2E2', color: '#DC2626', borderColor: '#FCA5A5' }
                          : report.severity === 'SAFE'
                          ? { backgroundColor: '#D1FAE5', color: '#22C55E', borderColor: '#86EFAC' }
                          : report.severity === 'MEDIUM'
                          ? { backgroundColor: '#FED7AA', color: '#F59E0B', borderColor: '#FCD34D' }
                          : { backgroundColor: '#FEF3C7', color: '#F59E0B', borderColor: '#FDE68A' }
                      }
                    >
                      {report.severity}
                    </span>
                  </div>
                  <p className="text-xs line-clamp-2 mb-2 leading-relaxed" style={{ color: '#334155' }}>{report.description}</p>
                  <div className="flex items-center justify-between text-[10px] font-medium" style={{ color: '#334155' }}>
                    <span className="px-2 py-0.5 rounded" style={{ backgroundColor: '#EFF6FF', color: '#2563EB' }}>{CATEGORY_LABELS[report.category]}</span>
                    <span>{new Date(report.timestamp).toLocaleString('tr-TR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Alt Panel - Chatbot (Sabit Yükseklik) */}
          <div className="h-[400px] flex flex-col border-t flex-shrink-0" style={{ borderColor: '#E2E8F0', minHeight: '400px', maxHeight: '400px' }}>
            <div className="px-4 py-3 border-b flex justify-between items-center" style={{ backgroundColor: '#2563EB', borderColor: '#2563EB' }}>
              <div className="flex items-center gap-2.5">
                <Bot size={18} className="text-white" />
                <div>
                  <span className="font-semibold text-sm text-white">Destek Asistanı</span>
                  <p className="text-xs text-white opacity-90">Seyahat güvenlik danışmanı</p>
                </div>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ backgroundColor: '#F8FAFC' }}>
              {chatMessages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-xl text-sm ${
                    msg.role === 'user' 
                      ? 'text-white rounded-br-none' 
                      : 'border rounded-bl-none shadow-sm'
                  }`}
                  style={msg.role === 'user' 
                    ? { backgroundColor: '#2563EB' }
                    : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#334155' }
                  }>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    
                    {/* Grounding Links */}
                    {msg.isGrounding && msg.groundingLinks && (
                      <div className="mt-3 pt-2" style={{ borderColor: '#E2E8F0' }}>
                        <p className="text-[10px] font-bold mb-1" style={{ color: '#334155' }}>KAYNAKLAR:</p>
                        <div className="flex flex-col gap-1">
                          {msg.groundingLinks.map((link, idx) => (
                            <a key={idx} href={link.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline text-xs transition-colors" style={{ color: '#2563EB' }}>
                              <MapPin size={10} />
                              {link.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white p-3 rounded-xl rounded-bl-none shadow-sm border" style={{ borderColor: '#E2E8F0' }}>
                    <div className="flex gap-1">
                      <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#94A3B8', animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#94A3B8', animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#94A3B8', animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleChatSubmit} className="p-4 bg-white border-t flex gap-2" style={{ borderColor: '#E2E8F0' }}>
              <input 
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="En yakın hastane nerede?"
                className="flex-1 border rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-300 font-medium focus:ring-2 focus:ring-blue-500"
                style={{ backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', color: '#0F172A' }}
              />
              <button 
                type="submit" 
                disabled={!chatInput.trim() || isChatLoading}
                className="text-white p-2.5 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-opacity hover:opacity-90"
                style={{ backgroundColor: '#2563EB' }}
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* --- Modals --- */}
      <AddReportModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleAddReport}
        selectedLocation={selectedLocation}
        currentUserLocation={userLocation}
      />

    </div>
  );
};

export default App;