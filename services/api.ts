import { IncidentReport, IncidentReportInput, Category, Severity } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const mapReport = (data: any): IncidentReport => ({
  id: String(data.id),
  title: data.title,
  description: data.description,
  category: data.category as Category,
  severity: data.severity as Severity,
  coordinates: {
    lat: Number(data.latitude),
    lng: Number(data.longitude)
  },
  timestamp: new Date(data.created_at).getTime(),
  authorName: data.author_name,
  status: data.status
});

export const fetchReports = async (timeFilter?: '24h' | '7d' | '30d'): Promise<IncidentReport[]> => {
  const params = new URLSearchParams();
  if (timeFilter) {
    params.append('time_filter', timeFilter);
  }
  
  const url = `${API_BASE_URL}/reports/${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Raporlar alınamadı");
  }
  const data = await res.json();
  return data.map(mapReport);
};

export const fetchStats = async (timeFilter: '24h' | '7d' | '30d' = '7d'): Promise<any> => {
  const res = await fetch(`${API_BASE_URL}/reports/stats/?time_filter=${timeFilter}`);
  if (!res.ok) {
    throw new Error("İstatistikler alınamadı");
  }
  return await res.json();
};

export const createReport = async (report: IncidentReportInput): Promise<IncidentReport> => {
  // Backend max_digits=9, decimal_places=6 bekliyor, bu yüzden 6 ondalık basamağa yuvarlıyoruz
  const latitude = Number(report.coordinates.lat.toFixed(6));
  const longitude = Number(report.coordinates.lng.toFixed(6));
  
  const body = {
    title: report.title,
    description: report.description,
    category: report.category,
    severity: report.severity,
    latitude: latitude,
    longitude: longitude,
    author_name: report.authorName || "Anonim Gezgin"
  };

  const res = await fetch(`${API_BASE_URL}/reports/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Rapor kaydedilemedi");
  }

  const data = await res.json();
  return mapReport(data);
};

