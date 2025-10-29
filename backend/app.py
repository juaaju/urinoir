from flask import Flask, jsonify, request, send_file
from pymodbus.client.sync import ModbusSerialClient
import threading
import time
from flask_cors import CORS
import pandas as pd
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)

# Konfigurasi Modbus
client = ModbusSerialClient(
    method='rtu',
    port='COM5',
    baudrate=4800,
    parity='N',
    stopbits=1,
    bytesize=8,
    timeout=2
)

registers_to_read = [
    (5, 9),
    (5, 7),
    (5, 3),
    (3, 0),
    (3, 1),
]

# Cache untuk menyimpan data terakhir
latest_data = {}

# File Excel untuk menyimpan data
EXCEL_FILE = 'data_sensor.xlsx'

# Fungsi background untuk baca Modbus
def read_modbus_loop():
    global latest_data
    if not client.connect():
        print("❌ Gagal konek ke port COM5")
        return

    print("✅ Terhubung ke HMI/PLC, mulai baca data secara background...")
    while True:
        temp_data = {}
        for unit, addr in registers_to_read:
            result = client.read_holding_registers(address=addr, count=1, unit=unit)
            key = f"4x-{unit}#{addr}"
            if not result.isError():
                temp_data[key] = result.registers[0]
            else:
                temp_data[key] = f"Gagal baca ({result})"
        latest_data = temp_data
        time.sleep(1)

# Mulai thread background
threading.Thread(target=read_modbus_loop, daemon=True).start()

# Endpoint API
@app.route('/read', methods=['GET'])
def read_registers():
    return jsonify(latest_data)

# ENDPOINT BARU: Simpan data ke Excel
@app.route('/save', methods=['POST'])
def save_data():
    try:
        data = request.json
        
        # Buat DataFrame dari data yang diterima
        df_new = pd.DataFrame(data['records'])
        
        # Cek apakah file Excel sudah ada
        if os.path.exists(EXCEL_FILE):
            # Baca Excel yang ada
            df_existing = pd.read_excel(EXCEL_FILE)
            # Gabungkan data lama dan baru
            df_combined = pd.concat([df_existing, df_new], ignore_index=True)
        else:
            df_combined = df_new
        
        # Simpan ke Excel
        df_combined.to_excel(EXCEL_FILE, index=False)
        
        print(f"✅ Data berhasil disimpan ke {EXCEL_FILE}")
        return jsonify({"success": True, "message": "Data berhasil disimpan"})
    except Exception as e:
        print(f"❌ Error simpan data: {str(e)}")
        return jsonify({"success": False, "message": str(e)}), 500

# ENDPOINT BARU: Download Excel
@app.route('/download', methods=['GET'])
def download_excel():
    try:
        if os.path.exists(EXCEL_FILE):
            return send_file(
                EXCEL_FILE,
                as_attachment=True,
                download_name=f'data_sensor_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx'
            )
        else:
            return jsonify({"success": False, "message": "File tidak ditemukan"}), 404
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/')
def index():
    return "API Modbus siap! Akses /read untuk ambil data."

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)