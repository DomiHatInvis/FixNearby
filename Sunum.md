# FixNearby | Sunum ve teknik hazırlık

## İngilizce açılış · 35 saniye

Imagine you have just moved to Sarajevo. Your kitchen tap starts leaking. You do not know a local plumber, and you cannot tell whether two quotes cover the same work. At the same time, an independent plumber may have the skills but no advertising budget. FixNearby connects these two people. Customers can compare costs, check reviews from completed bookings and choose a professional themselves. Local tradespeople can show their work and find customers without buying an ad.

## Canlı demo · yaklaşık 3 dakika

Önce ZIP'i çıkar ve Baslat.cmd ile sunucuyu aç. Tek tarayıcıda sağ üstteki hesap simgesinden **Switch demo role** ile ilerle. İstersen müşteri ve usta için iki farklı tarayıcı profili aç. HTML sürümünü kullanıyorsan tek sekmede rol değiştir.

1. Ana sayfada **Plumbing** seç. Fiyat sıralamasını, haritayı ve Adnan'ın profilini göster. **Request a quote** tek usta seçer. Ana sayfadaki **Post a job** otomatik eşleştirme sunar.
2. **Log in → Customer → My requests** üzerinden “Kitchen tap dripping” talebini aç. 65 KM teklifinde hortum ayrıca ücretlendiriliyor. 85 KM teklifinde standart bağlantı parçaları dahil. İki rakamı karşılaştırırken fiyatın kapsamını da anlat.
3. **Professional → Requests** kısmından aynı talebi aç. **Accept enquiry** seçip mesaj gönder. 75 KM ve “Labour and one replacement hose included” açıklamasıyla teklif ver.
4. **Customer** hesabına dön. Adnan'ın mesajını ve yeni teklifini aç. **Accept quote** ile 75 KM teklifini kabul et. Diğer seçenekler kapanır.
5. **Professional → Appointments** altında aynı işi aç. **Start job** ve **Complete job** ile ilerle. Dashboard'da kazanç toplamına 75 KM eklendiğini göster.
6. **Customer → My requests → Completed** altında işi aç. Dört yıldız ve “The leak is fixed and the price matched the quote.” yaz. Profilden güncellenen puanı göster. Aynı iş için ikinci yorum formu görünmez.
7. **Administrator** hesabında bekleyen başvuruyu, kullanıcı kontrollerini, kategorileri ve şikâyeti göster. **Approve** ile başvuruyu onayla. Users sekmesinden yeni profesyoneli bul.

Örnek talep daha önce kullanıldıysa Customer ile **Post a job → Plumbing** seç. Konumu Sarajevo, saati gelecekte boş bir gün 14.00 yap. “The kitchen tap is leaking.” yaz. Automatic seçiliyken Adnan'ın listede olduğunu kontrol et. Yeni talep gönder. Yeni taleplerde ücret teklifleri usta tarafından elle girilir.

## Sosyal sorumluluk · İngilizce kapanış

The lowest headline price may exclude materials. By making the scope of each quote visible, we help households compare what they can afford. A tradesperson can join without an advertising budget. Only the customer on a completed job can review it. A limitation is that new professionals start with no reviews. To check whether the system is fair, we would measure how often new providers receive a first booking and how many requests get more than one quote.

Örnek verilerle gerçek hayatta tasarruf sağlandığını iddia etme. Etkiyi ölçmek için ileride kullanabileceğin oranı açıkla. En az iki teklif alan talep sayısını toplam talep sayısına böl.

## Kodu çalışırken izlenecek sıra

| Dosya | Dersteki konu | Uygulamadaki görevi |
| --- | --- | --- |
| src/main.tsx | React, Router, Context, useEffect | Rotaları, oturumu ve yenilemeyi yönetir. |
| src/Discover.tsx ve src/ui.tsx | Props, map, filter, sort | Kategorileri ve usta kartlarını üretir. |
| src/Booking.tsx | Form, onSubmit, useState | Hizmeti, konumu, zamanı ve usta seçimini toplar. |
| shared/model.ts | TypeScript, diziler, fonksiyonlar | İş tipleri, uzaklık, puan ve uygunluğu hesaplar. |
| src/Jobs.tsx | Koşullu gösterim, olaylar | Teklif, mesaj, iş durumu ve yorum ekranlarını oluşturur. |
| src/Dashboards.tsx | Component, reduce | Başvuru, yönetim ve kazanç toplamını gösterir. |
| src/client.ts ve server/api.js | fetch, JSON, Express | Tarayıcı isteğini alır, oturumu ve dosya erişimini kontrol eder. |
| shared/actions.ts | if, nesneler, doğrulama | Rol ve iş durumuna göre hangi işlem yapılabilir karar verir. |
| server/store.js | SQLite, API, async/await | Yerel veya Supabase verisine erişir. |
| src/Map.tsx ve supabase/schema.sql | Projeye özel ek teknolojiler | Haritayı ve bulut kayıtlarını sağlar. |

## Hocanın sorabileceği sorular

**1. What is the difference between state and props?**  
State bileşenin kendi değişen verisidir. Örneğin Find içindeki arama metni state'tir. ProCard bileşenine verilen p ise üst bileşenden gelen bir prop'tur.

**2. Why do you use event.preventDefault()?**  
Form gönderiminin sayfayı yenilemesini önler. Böylece FormData ile alanları alıp sonucu bekleyebiliriz.

**3. How do you recommend professionals?**  
Hizmete göre filtreleriz. Müsait olanlar önce gelir. Sıralama puanı 2 × yıldız ortalaması − kilometre uzaklığıdır. Eşitlikte saatlik fiyatı düşük olan öne gelir. Otomatik davette çalışma saati, hizmet yarıçapı ve rezervasyon çakışması da kontrol edilir. En fazla üç kişi çağrılır. Örneğin 4,8 yıldız ve 2 km için puan 7,6 olur.

**4. Can a user become an administrator by changing the frontend?**  
Express kimliği oturumdan alır. Bulutta yönetici UUID değerini sunucu ayarından kontrol eder. Moderasyon işleminde tekrar izin kontrolü yapılır. Tek dosyalık HTML provasında tüm veri tarayıcıdadır ve bu güvence yoktur.

**5. What prevents fake reviews?**  
Sunucu işi arar. Yorumu gönderen müşteri o işin sahibi olmalı, durum Completed olmalı ve aynı iş numarasıyla başka yorum bulunmamalı. Yıldız bir ile beş arasında tam sayı olmalı.

**6. What happens when two customers book the same slot?**  
Teklif kabulünde zaman aralığı tekrar kontrol edilir. İki işlem aynı veri sürümünü okursa ilk kayıttan sonra sürüm yükselir ve ikinci yazma reddedilir. Kullanıcı yenileyince güncel durumu görür.

**7. How are messages kept private?**  
Mesaj iş ve usta kimliğiyle eşleştirilir. Aynı talebe davet edilen iki ustanın teklifleri ve konuşmaları ayrıdır. Müşteri iki konuşmaya da erişebilir.

**8. What does useEffect do here?**  
İlk yüklemede veri çekilir. Başka bir effect aktif sekmede beş saniyelik yenileme kurar ve bileşen kapanınca zamanlayıcıyı temizler. Buna polling denir.

**9. Why use TypeScript if the server validates input?**  
TypeScript geliştirme sırasında hatalı veri tiplerini fark etmemizi sağlar. Ağdan gelen verinin doğru olduğunu garanti etmez. Sunucu bu yüzden ayrıca doğrulama yapar.

**10. What is the difference between SQLite and Supabase here?**  
SQLite bilgisayardaki bir dosyada kayıt tutar. Supabase sürümünde Auth kimliği doğrular, PostgreSQL uygulama kayıtlarını, Storage ise fotoğrafları tutar. Her ikisinde aynı iş kuralları kullanılır.

Her ekip üyesi bir tur müşteri, bir tur usta rolünü oynasın. Ardından kodda “Accept quote” düğmesinden başlayıp run, call, POST /api/action, apply, commit ve refresh sırasını göstersin.
