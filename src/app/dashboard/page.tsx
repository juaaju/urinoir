"use client";
import { SensorCard } from "../../components/SensorCard";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface SensorData {
  "4x-3#0": number; // kekeruhan
  "4x-3#1": number; // suhu
  "4x-5#3": number; // ph
  "4x-5#7": number; // alkohol
  "4x-5#9": number; // vco
}

export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [sensorData, setSensorData] = useState<SensorData | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  // Batasi re-render dengan useMemo/useCallback
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  
  // Form state
  const [nama, setNama] = useState("");
  const [nik, setNik] = useState("");
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const isLoggedIn = localStorage.getItem("loggedIn");
    if (!isLoggedIn) {
      router.push("/");
    } else {
      setLoading(false);
    }
  }, [router]);



    useEffect(() => {
    const fetchSensorData = async () => {
        try {
        const response = await fetch("http://localhost:5000/read");
        const data = await response.json();
        
        // Cek apakah data berubah, baru update
        if (JSON.stringify(data) !== JSON.stringify(sensorData)) {
            setSensorData(data);
        }
        } catch (error) {
        console.error("Error:", error);
        }
    };

    const interval = setInterval(fetchSensorData, 1000);
    return () => clearInterval(interval);
    }, []); // Empty dependency!

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    router.push("/");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nama || !nik || !tanggal) {
      alert("Mohon lengkapi semua data!");
      return;
    }

    setIsRecording(true);
    setRecordingProgress(0);

    // Rekam data selama 10 detik (5 kali dengan interval 2 detik)
    const recordedData: SensorData[] = [];
    const recordCount = 5; // 10 detik / 2 detik per fetch
    
    for (let i = 0; i < recordCount; i++) {
      try {
        const response = await fetch("http://localhost:5000/read");
        const data = await response.json();
        recordedData.push(data);
        setRecordingProgress(((i + 1) / recordCount) * 100);
        
        if (i < recordCount - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000)); // tunggu 2 detik
        }
      } catch (error) {
        console.error("Error recording data:", error);
        alert("Gagal merekam data sensor!");
        setIsRecording(false);
        return;
      }
    }

    // Simpan ke Excel
    saveToExcel(recordedData);
    
    setIsRecording(false);
    setRecordingProgress(0);
    
    // Reset form
    setNama("");
    setNik("");
    setTanggal(new Date().toISOString().split('T')[0]);
    
    alert("Data berhasil disimpan ke server!");
  };

  const saveToExcel = async (recordedData: SensorData[]) => {
    // Buat array data untuk Excel
    const excelData = recordedData.map((data, index) => ({
      "No": index + 1,
      "Nama": nama,
      "NIK": nik,
      "Tanggal": tanggal,
      "Waktu Rekam": `Detik ke-${(index + 1) * 2}`,
      "Kekeruhan (NTU)": data["4x-3#0"],
      "Suhu (°C)": data["4x-3#1"] / 10,
      "pH": data["4x-5#3"] / 10,
      "Alkohol (%)": data["4x-5#7"] / 100,
      "VCO (ppm)": data["4x-5#9"] / 100,
    }));

    // Kirim ke Flask untuk disimpan
    try {
      const response = await fetch("http://localhost:5000/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ records: excelData }),
      });

      const result = await response.json();
      
      if (result.success) {
        console.log("✅ Data berhasil disimpan ke server");
      } else {
        console.error("❌ Gagal simpan data:", result.message);
        alert("Gagal menyimpan data ke server!");
      }
    } catch (error) {
      console.error("❌ Error kirim data:", error);
      alert("Gagal mengirim data ke server!");
    }
  };

  const handleDownload = () => {
    // Download Excel dari Flask
    window.open("http://localhost:5000/download", "_blank");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Mapping sensor data dengan status
  const getSensorStatus = (value: number, type: string): "normal" | "warning" | "danger" => {
    switch(type) {
      case "ph":
        if (value >= 60 && value <= 80) return "normal";
        if (value >= 50 && value < 60 || value > 80 && value <= 90) return "warning";
        return "danger";
      case "turbidity":
        if (value < 10) return "normal";
        if (value < 20) return "warning";
        return "danger";
      case "temperature":
        if (value >= 200 && value <= 300) return "normal";
        if (value >= 180 && value < 200 || value > 300 && value <= 320) return "warning";
        return "danger";
      case "alcohol":
        if (value < 5) return "normal";
        if (value < 10) return "warning";
        return "danger";
      case "vco":
        if (value < 5) return "normal";
        if (value < 10) return "warning";
        return "danger";
      default:
        return "normal";
    }
  };

  const sensors = sensorData ? [
    { 
      id: "ph", 
      name: "pH", 
      value: sensorData["4x-5#3"] / 10, 
      unit: "", 
      status: getSensorStatus(sensorData["4x-5#3"], "ph")
    },
    { 
      id: "turbidity", 
      name: "Kekeruhan", 
      value: sensorData["4x-3#0"], 
      unit: "NTU", 
      status: getSensorStatus(sensorData["4x-3#0"], "turbidity")
    },
    { 
      id: "alcohol", 
      name: "Alkohol", 
      value: sensorData["4x-5#7"] / 100, 
      unit: "%", 
      status: getSensorStatus(sensorData["4x-5#7"], "alcohol")
    },
    { 
      id: "temperature", 
      name: "Suhu", 
      value: sensorData["4x-3#1"] / 10, 
      unit: "°C", 
      status: getSensorStatus(sensorData["4x-3#1"], "temperature")
    },
    { 
      id: "vco", 
      name: "VCO", 
      value: sensorData["4x-5#9"] / 100, 
      unit: "ppm", 
      status: getSensorStatus(sensorData["4x-5#9"], "vco")
    },
  ] : [];

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-white-600 flex items-center justify-center shadow-lg">
                <Image
                  src="/logo.png"
                  alt="Logo"
                  width={32}
                  height={32}
                />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Monitoring Urinoir</h1>
                <p className="text-sm text-gray-500">Real-time sensor monitoring system</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition font-medium text-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Overview */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-700">Status Sensor</h2>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-500">Live</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {sensors.length > 0 ? sensors.map((sensor) => (
              <SensorCard
                key={sensor.id}
                name={sensor.name}
                value={sensor.value}
                unit={sensor.unit}
                status={sensor.status}
              />
            )) : (
              <div className="col-span-5 text-center py-8 text-gray-500">
                Menunggu data sensor...
              </div>
            )}
          </div>
        </div>

        {/* Form Rekam Data */}
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Rekam Data</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Nama */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nama Pasien
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                  placeholder="Masukkan nama"
                  disabled={isRecording}
                  required
                />
              </div>

              {/* NIK */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  NIK
                </label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  maxLength={16}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                  placeholder="16 digit NIK"
                  disabled={isRecording}
                  required
                />
              </div>

              {/* Tanggal */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                  disabled={isRecording}
                  required
                />
              </div>
            </div>

            {/* Progress Bar saat Recording */}
            {isRecording && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Merekam data sensor...</span>
                  <span className="text-sm text-gray-500">{recordingProgress.toFixed(0)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${recordingProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Button */}
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={handleDownload}
                className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition shadow-md hover:shadow-lg flex items-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Download Excel</span>
              </button>
              
              <button
                type="submit"
                disabled={isRecording}
                className={`px-6 py-2 font-medium rounded-lg transition shadow-md hover:shadow-lg ${
                  isRecording 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                {isRecording ? 'Merekam...' : 'Simpan Data'}
              </button>
            </div>
          </form>
          
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">
              ℹ️ Data sensor akan direkam selama 10 detik dan disimpan ke server. Klik "Download Excel" untuk mengunduh semua data.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}