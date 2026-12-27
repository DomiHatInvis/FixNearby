# FixNearby · CS412

Sarajevo için yerel hizmet pazarı. Evinde onarım gereken biri fiyatları ve doğrulanmış iş yorumlarını karşılaştırır. Bağımsız ustalar ilan satın almadan müşteriye ulaşır. Arayüz İngilizce, fiyatlar Bosna-Hersek konvertibl markı (KM) cinsindedir. Demo kişileri, fotoğrafları ve geçmiş işlemleri kurgusaldır.

## Çalıştırma

1. ZIP dosyasını tamamen çıkar. Windows'ta Node.js 24 veya daha yeni bir sürüm yüklüyse **Baslat.cmd** dosyasına çift tıkla. Komut penceresini açık tut. Sayfa otomatik açılmazsa [yerel uygulamaya git](http://127.0.0.1:3080). Durdurmak için Ctrl+C kullan.
2. Node yoksa **FixNearby.html** dosyasını Chrome veya Edge ile aç. Bu sürüm aynı tarayıcıda çalışır. Tarayıcının yerel depolama alanı açık olmalı. Özel bilgileri, gerçek parolanı veya kişisel fotoğraflarını kullanma.
3. Sağ üstten **Log in** seç. **Explore the demo** altında bir role tıkla. Sonra sağ üstteki hesap simgesinden **Switch demo role** seçerek diğer hesaba geçebilirsin. Mobilde menü simgesini kullan.

| Rol | E-posta |
| --- | --- |
| Customer | customer@fixnearby.test |
| Professional | pro@fixnearby.test |
| Administrator | admin@fixnearby.test |

Üç örnek hesabın parolası `Nearby2026!`. Demo dışında bu hesaplar oluşturulmaz.

**Veriler ayrı tutulur.** HTML sürümü tarayıcıda, hazır sunucu sürümü Demo/data/fixnearby.sqlite içinde, kaynak koddan açılan uygulama FixNearby/data/fixnearby.sqlite içinde saklar. Bir sunum boyunca aynı sürümü kullan. Örnek randevular ilk açılıştan bir ve iki gün sonrası içindir. Tarihleri geçmişse Post a job ile yeni talep aç. Hazır demoyu sıfırdan denemek için arşivi boş bir klasöre çıkar.

## Kaynak kodla çalışma

Kaynak kodlar ve hazır demo aynı klasördedir. Terminalde Baslat.cmd ile package.json bulunan FixNearby klasörüne gir. Node 24+ ve ilk kurulumda npm paketlerine erişim gerekir.

```powershell
npm.cmd ci
npm.cmd run dev
```

[127.0.0.1:3080](http://127.0.0.1:3080) adresini aç. Değişiklikten sonra sayfayı yenile. Sunucu dosyalarını değiştirince komutu yeniden çalıştır. Aynı anda yalnızca tek sunucuyu 3080 portunda çalıştır. Geliştirme sunucusunu durdurduktan sonra aşağıdaki komutlarla test ve derleme yapabilirsin.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd start
```

macOS ve Linux'ta npm.cmd yerine npm kullan. Kaynaktaki index.html Vite giriş noktasıdır. Diskten açılabilecek tek dosyayı yeniden oluşturmak için `npm.cmd run standalone` çalıştır. Üst klasördeki FixNearby.html yeniden yazılır. Baslat.cmd Demo klasöründeki önceden derlenmiş sürümü çalıştırır. Değişikliklerini doğrudan denemek için geliştirme sunucusunu kullan. Paketleme betiği `node scripts/bundle.js` derlemeden sonra bulunduğun proje altında Demo klasörü üretir.

## Supabase bağlantısı

1. Yeni ve bu projeye özel bir Supabase projesi aç. SQL Editor'da **supabase/schema.sql** dosyasının tamamını çalıştır. On kategori, sekiz veri tablosu, sürüm tablosu, iki RPC ve özel fixnearby depolama alanı oluşturulur. Canlı veritabanına örnek kullanıcı ve yorum eklenmez.
2. Authentication bölümünde Email ile girişi aç. Site URL olarak yerel uygulama adresini tanımla. Yönetici olacak kullanıcıyı oluşturup e-postasını doğrula. Authentication > Users ekranından kullanıcı UUID değerini al.
3. Kaynak klasöründe `Copy-Item .env.example .env` komutuyla yerel ayar dosyasını oluştur. SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY ve ADMIN_USER_ID alanlarını doldur. Son alan yönetici UUID değeridir. Sunucu anahtarı yalnızca Express tarafından okunur. VITE_ ön eki kullanma. .env dosyasını teslim etme veya Git'e gönderme.
4. `npm.cmd run build` ardından `npm.cmd start` çalıştır. Terminalde Supabase yazdığını kontrol et. Yönetici hesabıyla giriş yap. Ayrı bir kullanıcı kaydet, gerekiyorsa e-postasını doğrula ve Become a pro formunu doldur. Yönetici başvuruyu onaylayınca eşleşme yapılabilir. İki kişiyi aynı anda denemek için ayrı tarayıcı profilleri kullan.
5. Yerel veriye dönmek için üç Supabase bağlantı alanını boşalt ve sunucuyu yeniden başlat. Kısmi yapılandırmada sunucu yanlış veritabanına yazmamak için durur.

## Veri akışı ve sınırlar

- React formu bir eylemi JSON olarak Express'e yollar. Sunucu oturum çerezini kontrol eder. shared/actions.ts izinleri ve durum geçişini doğrular. Ardından sunucu sürüm numarası ile kaydeder. GET /api/state yalnızca ilgili hesaba gösterilecek alanları döndürür.
- Bulut sürümünde Express, Supabase Auth, PostgREST RPC ve Storage servislerini HTTP ile çağırır. Erişim anahtarı sunucu belleğinde kalır. Tarayıcı rastgele bir HttpOnly oturum kimliği alır. SQL tablolarında RLS açıktır. Tarayıcıya doğrudan tablo veya RPC yetkisi verilmez. Dosyalar sunucunun erişim kontrolünden geçer. İletiler messages, bildirimler notices tablosundadır. Aktif sekme beş saniyede bir güncellenir.
- Yerel Express sürümünde kullanıcı parolaları ayrı tuzlarla scrypt kullanılarak saklanır. Demo hesapları herkesin erişimine açıktır. HTML sürümü sunum içindir ve sunucu güvenliği sağlamaz. Canlı kullanıcılar için bu iki demo modunu yayımlama.
- Konum seçimi kullanıcı izniyle çalışır. Adres araması Nominatim'e gider. Harita Leaflet ve OpenStreetMap üzerinden yüklenir. İnternet kapalıysa hazır Saraybosna bölgelerini ve numaralı konumları kullan. Mesafeler kuş uçuşudur. Randevular birer saattir. Form cihazın saatini alır ve rezervasyonu Saraybosna saatine çevirir.
- İş bedeli müşteri ile usta arasında ödenir. Kazanç göstergesi tamamlanmış işlerin kabul edilen fiyat toplamıdır. Sistem ödeme tahsil etmez. Doğrulama rozeti yönetici değerlendirmesini gösterir.
- Tasarım tek sunuculu ders projesi ölçeğindedir. Bir işlem için sunucu tüm veri kümesini okur. Oturum süresi dolduğunda veya sunucu yeniden başladığında tekrar giriş gerekir. Büyük ölçekli kullanım için sayfalama, kullanıcıya özel sorgular, kalıcı oturumlar, dosya temizliği ve barındırılan harita hizmeti planlanmalıdır. HTTPS arkasında HTTPS_COOKIE=true kullanılmalıdır.

## Teknik başvuru

- [Supabase Auth](https://supabase.com/docs/guides/auth) · [Supabase Storage](https://supabase.com/docs/guides/storage) · [Database functions](https://supabase.com/docs/guides/database/functions)
- [Leaflet 1.x](https://leafletjs.com/examples-v1/quick-start/) · [OpenStreetMap](https://www.openstreetmap.org/copyright) · [Nominatim kullanım koşulları](https://operations.osmfoundation.org/policies/nominatim/)
- Arayüz ikonları Lucide. Lisans metinleri paket içindeki Demo/NOTICE.txt dosyasındadır.

