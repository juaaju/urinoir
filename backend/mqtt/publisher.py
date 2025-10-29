from pymodbus.client.sync import ModbusSerialClient
from paho.mqtt import client as mqtt_client
import json, time, random

# ---------- Konfigurasi MQTT ----------
BROKER = "localhost"     # atau IP broker kamu, misal "192.168.1.10"
PORT = 1883
TOPIC = "modbus/data"
CLIENT_ID = f"modbus-pub-{random.randint(0, 1000)}"

# ---------- Setup MQTT ----------
mqtt = mqtt_client.Client(CLIENT_ID)
mqtt.connect(BROKER, PORT, 60)
mqtt.loop_start()

# ---------- Konfigurasi Modbus ----------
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
    (0, 9),
    (0, 7),
    (0, 3),
    (3, 0),
    (3, 1),
]

if client.connect():
    print("✅ Terhubung ke HMI/PLC — mulai baca dan publish data ke MQTT...\n")
    try:
        while True:
            data = {}
            for unit, addr in registers_to_read:
                result = client.read_holding_registers(address=addr, count=1, unit=unit)
                key = f"4x-{unit}#{addr}"
                if not result.isError():
                    data[key] = result.registers[0]
                else:
                    data[key] = None
            # Publish data ke broker
            mqtt.publish(TOPIC, json.dumps(data))
            print(f"📡 Publish ke {TOPIC}: {data}")
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n❌ Dihentikan oleh user.")
else:
    print("❌ Gagal konek ke port COM5")

client.close()
