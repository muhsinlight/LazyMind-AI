# 🧠 LazyMind AI - Akıllı Verimlilik Asistanı

LazyMind AI; bilgisayar kullanım alışkanlıklarınızı takip eden, aktif pencerelerinizi analiz ederek verimliliğinizi ölçen, kişisel hedefler belirlemenize yardımcı olan ve yapay zeka (Gemini API) destekli haftalık/aylık raporlar sunan modern bir üretkenlik takip sistemidir.

Proje, tek bir çatı altında (monorepo) pnpm workspace kullanılarak yapılandırılmış üç ana bileşenden oluşmaktadır.

---

## 📂 Proje Yapısı ve Bileşenler

### 1. 🖥️ Desktop Tracker (Masaüstü Takip İstemcisi) - `/desktop`
Bilgisayarınızda arka planda çalışan ve etkin pencerenizi izleyen hafif (headless) bir Node.js servisidir.

* **Aktif Pencere İzleme (`tracker.ps1` & `watcher.js`):** Windows işletim sisteminde odaklanılan (active window) pencerenin adını ve uygulamanın başlığını saniyelik hassasiyetle yakalar.
* **Akıllı Oturum Yönetimi (`engine.js`):** Pencere geçişlerini yumuşatmak için debounce (geciktirme) uygular. Kullanıcı bilgisayar başında olmadığında (hareketsizlik/idle durumunda) takibi otomatik olarak askıya alır.
* **Yerel Tampon Bellek (`storage.js`):** İnternet bağlantısı kesildiğinde veri kaybını önlemek için aktiviteleri yerel bir `buffer.json` dosyasında depolar.
* **Senkronizasyon ve Hata Yönetimi (`sync.js`):** İnternet geldiğinde tamponlanan verileri toplu halde (batch) backend'e gönderir. Bağlantı hatalarında üstel geri çekilme (exponential backoff) algoritması uygular.
* **Güvenli Kimlik Depolama (`credential-store.js`):** Kullanıcı şifrelerini asla diske veya düz metin olarak kaydetmez. `keytar` kütüphanesi aracılığıyla işletim sisteminin yerel kimlik kasasını (Windows Credential Vault / macOS Keychain) kullanarak JWT token'larını şifrelenmiş olarak saklar.

### 2. ⚙️ Backend (Arka Uç Servisi) - `/backend`
Tüm verileri toplayan, analiz eden ve istemcilere sunan NestJS tabanlı RESTful ve WebSocket API servisidir.

* **Yetkilendirme (`auth`):** JWT tabanlı erişim (Access Token) ve yenileme (Refresh Token) mekanizmalarını yönetir.
* **Aktivite Yönetimi (`activities`):** Gelen tekil veya toplu pencere aktivitelerini kaydeder.
* **Kategorizasyon Kuralları (`categories`):** Belirli uygulamaların veya kelimelerin hangi kategorilere (Geliştirme, Sosyal Medya, Eğlence vb.) gireceğini ve verimlilik katsayılarını dinamik olarak belirler.
* **Hedef Takibi (`goals`):** Belirli kategorilerde günlük zaman limitleri koymanızı (örneğin: Sosyal Medyada 1 saat sınır, Geliştirmede 4 saat hedef) sağlar.
* **Akıllı Verimlilik Puanlama (`productivity`):** Kategorilere atanan ağırlıklara göre saatlik, günlük üretkenlik skorunuzu hesaplar.
* **Yapay Zeka Raporları (`reports`):** Google Gemini API (`@google/generative-ai`) entegrasyonuyla verimlilik alışkanlıklarınızı analiz eder ve size özel metinsel verimlilik raporları hazırlar.
* **Veritabanı (`drizzle`):** PostgreSQL veritabanını Drizzle ORM kullanarak yüksek performanslı şekilde yönetir.

### 3. 📊 Frontend (Kullanıcı Arayüzü) - `/frontend`
Kullanıcının verilerini takip edebildiği, grafiklerle görselleştirilmiş modern bir Vite + React web uygulamasıdır.

* **Gerçek Zamanlı Güncellemeler (WebSockets):** Masaüstü uygulamasının gönderdiği aktif pencere bilgisini `socket.io-client` üzerinden anlık olarak yakalar ve sayfayı yenilemeden gösterir.
* **Veri Yönetimi (React Query):** Sunucu durumunu önbelleğe alır (cache) ve ağ trafiğini optimize eder.
* **Üretkenlik Paneli (Dashboard):** Günlük üretkenlik skorunuzu, saatlik aktivite dağılımınızı ve kategori bazlı süre grafiğinizi gösterir.

---

## 🛠️ Kurulum Adımları

Projeyi kendi ortamınızda (yerel bilgisayarda veya uzak bir sunucuda) kurmak için aşağıdaki adımları izleyin.

### 1. Bağımlılıkların Yüklenmesi
Kök (root) dizinde terminali açıp tüm workspace projelerinin bağımlılıklarını tek seferde indirin:
```bash
pnpm install
```

### 2. İstemci Yapılandırması
Masaüstü takip istemcisinin, kurduğunuz backend API sunucusuna bağlanabilmesi için [desktop/config.json](file:///c:/Users/Takuma/Desktop/LazyMind%20AI/desktop/config.json) dosyasını düzenleyin:
```json
{
  "apiUrl": "http://<SUNUCU_IP_VEYA_ALAN_ADI>:<PORT>/api"
}
```
*(Örneğin yerel çalışma için: `http://localhost:3000/api`)*

---

## 🔐 İlk Kez Çalıştırma ve Giriş Yapma (Giriş Sihirbazı)

Masaüstü uygulaması ilk açılışta kimlik doğrulaması için e-posta ve şifrenizi girmenizi bekler. Ancak toplu başlatma modu (`pnpm run dev`) logları karıştırdığı için giriş yapmanızı engeller.

Bu yüzden **sadece ilk kuruluma özel olarak** şu adımları izleyin:

1. Önce backend sunucusunu çalıştırın:
   ```bash
   pnpm run dev:backend
   ```
2. **Ayrı bir terminal penceresi açın** ve masaüstü uygulamasını tek başına çalıştırarak giriş sihirbazını tetikleyin:
   ```bash
   pnpm -C desktop start
   ```
3. Terminalde sizden istenen e-posta ve şifrenizi girin.
4. Giriş başarılı olduktan ve token'lar işletim sistemi kasasına kaydedildikten sonra bu terminali kapatabilirsiniz.

---

## 🚀 Projeyi Başlatma

Kurulum tamamlandıktan sonra, kök dizinde aşağıdaki komutu çalıştırarak sunucu ve arayüz servislerini (Backend ve Frontend) aynı anda başlatabilirsiniz:

```bash
pnpm run dev
```

Masaüstü takip istemcisini (Desktop Tracker) ise logları gözlemleyebilmek ve gerektiğinde giriş yapabilmek için **ayrı bir terminal penceresinde** başlatmalısınız:

```bash
pnpm run dev:desktop
```

---

## 💻 Kullanışlı Komutlar

| Komut | Açıklama |
| :--- | :--- |
| `pnpm run dev` | Sunucu ve arayüz servislerini (Backend & Frontend) tek seferde başlatır. |
| `pnpm run dev:backend` | Sadece backend uygulamasını izleme modunda başlatır. |
| `pnpm run dev:frontend` | Sadece frontend arayüzünü geliştirme modunda başlatır. |
| `pnpm run dev:desktop` | Masaüstü takip istemcisini (Desktop Tracker) başlatır. |
| `pnpm run build` | Üretim (production) ortamı için projeleri derler. |
| `pnpm run db:migrate` | Veritabanı tablolarını günceller. |
