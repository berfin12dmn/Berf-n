const navItems = document.querySelectorAll(".nav-item[data-view]");
const pageTitle = document.getElementById("pageTitle");
const dashboardContent = document.getElementById("dashboardContent");
const viewContent = document.getElementById("viewContent");
const modalBackdrop = document.getElementById("modalBackdrop");
const projectForm = document.getElementById("projectForm");
const toast = document.getElementById("toast");
const campaignStorageKey = "noir-campaigns-v1";
const briefStorageKey = "noir-briefs-v1";
const planStorageKey = "noir-media-plan-v1";

const initialCampaigns = [
  { id: "vento-winter", name: "Vento Coffee / Kış Menüsü", brand: "Vento Coffee", channel: "Instagram & TikTok", budget: 4200, status: "Devam Ediyor", note: "Kış menüsü için dikey video ve ürün odaklı sosyal reklamlar.", date: "18 Ara" },
  { id: "luma-series", name: "Luma Skin / Yeni Seri", brand: "Luma Skin", channel: "Instagram & Facebook", budget: 3600, status: "İncelemede", note: "Yeni cilt bakım serisi için carousel ve story kreatifleri.", date: "21 Ara" },
  { id: "forma-run", name: "Forma Active / Kış Koşusu", brand: "Forma Active", channel: "YouTube Ads", budget: 5100, status: "Tamamlandı", note: "Kış koşusu lansman filmi ve erişim kampanyası.", date: "26 Ara" },
  { id: "mori-home", name: "Mori Home / Evde Yenilen", brand: "Mori Home", channel: "Google Ads", budget: 2800, status: "Devam Ediyor", note: "Arama ve yeniden pazarlama kampanyası.", date: "31 Ara" }
];

let campaigns = loadCampaigns();
let activeView = "Kampanya Özeti";
let isBriefMode = false;

function loadCampaigns() {
  const saved = localStorage.getItem(campaignStorageKey);
  return saved ? JSON.parse(saved) : initialCampaigns.map((campaign) => ({ ...campaign }));
}
function saveCampaigns() {
  localStorage.setItem(campaignStorageKey, JSON.stringify(campaigns));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function initials(value) {
  return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function statusClass(status) {
  if (status === "Tamamlandı") return "completed";
  if (status === "İncelemede") return "review";
  return "in-progress";
}

function renderCampaignRows(target) {
  target.innerHTML = campaigns.map((campaign) => `
    <button class="project-row" data-campaign-id="${escapeHTML(campaign.id)}" type="button">
      <span class="project-icon">${escapeHTML(initials(campaign.brand))}</span>
      <span class="project-info"><strong>${escapeHTML(campaign.name)}</strong><small>${escapeHTML(campaign.channel)} • ₺${Number(campaign.budget).toLocaleString("tr-TR")}/gün</small></span>
      <span class="status ${statusClass(campaign.status)}">${escapeHTML(campaign.status)}</span>
    </button>`).join("");
}

function renderDashboard() {
  renderCampaignRows(document.querySelector(".project-list"));
  const running = campaigns.filter((campaign) => campaign.status === "Devam Ediyor").length;
  document.querySelector(".projects-panel .eyebrow").textContent = `YAYINDA • ${running} KAMPANYA`;
  document.querySelector(".metrics .metric-card:first-child > strong").textContent = String(campaigns.filter((campaign) => campaign.status !== "Tamamlandı").length);
  const countBadge = document.querySelector('[data-view="Kampanyalar"] b');
  if (countBadge) countBadge.textContent = String(campaigns.length);
}

function routeTo(view, options = {}) {
  activeView = view;
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  pageTitle.textContent = view;
  const actionLabel = ["Hakkında", "Müşteriler"].includes(view) ? "İş Birliği Brief’i" : "Kampanya Oluştur";
  document.querySelector("#newProjectButton span").textContent = actionLabel;
  document.getElementById("newProjectButton").setAttribute("aria-label", actionLabel);
  document.getElementById("notificationPopover").hidden = true;
  document.getElementById("profilePopover").hidden = true;

  if (view === "Kampanya Özeti") {
    dashboardContent.hidden = false;
    viewContent.hidden = true;
    if (!options.keepScroll) window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  dashboardContent.hidden = true;
  viewContent.hidden = false;
  viewContent.innerHTML = renderView(view);
  if (view === "Kampanyalar") renderCampaignGrid();
  if (view === "Kreatif Stüdyo") renderTasks();
  if (view === "Medya Planı") updateMediaPlan();
  if (view === "Ayarlar") {
    const role = localStorage.getItem("noir-profile-role");
    const roleSelect = viewContent.querySelector('[name="role"]');
    if (role) roleSelect.value = role;
  }
  if (!options.keepScroll) window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderView(view) {
  if (view === "Kampanyalar") return renderCampaignsView();
  if (view === "Kreatif Stüdyo") return renderStudioView();
  if (view === "Medya Planı") return renderMediaView();
  if (view === "Raporlar") return renderReportsView();
  if (view === "Müşteriler") return renderClientsView();
  if (view === "Hakkında") return renderAboutView();
  if (view === "Ayarlar") return renderSettingsView();
  return `<div class="view-empty"><p class="eyebrow">NOIR CREATIVE CO.</p><h2>Bu alan bulunamadı</h2><button class="primary-btn" data-view="Kampanya Özeti">Özete dön <b>→</b></button></div>`;
}

function renderCampaignsView() {
  return `<div class="view-heading"><div><p class="eyebrow">MÜŞTERİ İŞLERİ</p><h2>Kampanya yönetimi</h2><p>Markaların aktif medya çalışmalarını, kanallarını ve günlük bütçelerini tek yerden takip et.</p></div><button class="primary-btn" data-action="new-campaign">Kampanya oluştur <b>+</b></button></div>
    <div class="filter-bar"><label class="search-field"><span>⌕</span><input id="campaignSearch" type="search" aria-label="Kampanya veya marka ara" placeholder="Kampanya veya marka ara"></label><select id="campaignStatusFilter" aria-label="Duruma göre filtrele"><option value="">Tüm durumlar</option><option>Devam Ediyor</option><option>İncelemede</option><option>Tamamlandı</option></select><span class="result-count" id="campaignCount"></span></div>
    <div class="campaign-grid" id="campaignGrid"></div>`;
}

function renderCampaignGrid(query = "", status = "") {
  const grid = document.getElementById("campaignGrid");
  if (!grid) return;
  const normalizedQuery = query.trim().toLocaleLowerCase("tr-TR");
  const filtered = campaigns.filter((campaign) => {
    const matchesText = `${campaign.name} ${campaign.brand} ${campaign.channel}`.toLocaleLowerCase("tr-TR").includes(normalizedQuery);
    return matchesText && (!status || campaign.status === status);
  });
  document.getElementById("campaignCount").textContent = `${filtered.length} kampanya`;
  grid.innerHTML = filtered.length ? filtered.map((campaign) => `
    <article class="campaign-card">
      <div class="campaign-card-top"><span class="project-icon">${escapeHTML(initials(campaign.brand))}</span><span class="status ${statusClass(campaign.status)}">${escapeHTML(campaign.status)}</span></div>
      <p class="eyebrow">${escapeHTML(campaign.brand)} • ${escapeHTML(campaign.channel)}</p>
      <h3>${escapeHTML(campaign.name)}</h3>
      <p class="campaign-note">${escapeHTML(campaign.note || "Kampanya için henüz açıklama eklenmedi.")}</p>
      <div class="campaign-card-bottom"><span>GÜNLÜK BÜTÇE<strong>₺${Number(campaign.budget).toLocaleString("tr-TR")}</strong></span><button class="text-btn" data-campaign-id="${escapeHTML(campaign.id)}">Detayları aç →</button></div>
    </article>`).join("") : `<div class="empty-state"><strong>Aramana uygun kampanya yok.</strong><span>Filtreleri temizle veya yeni kampanya oluştur.</span><button class="text-btn" data-action="clear-campaign-filters">Filtreleri temizle</button></div>`;
}

function renderStudioView() {
  const defaultTasks = [
    { date: "18", month: "ARA", time: "11:00", title: "Vento Reels çekimi", detail: "3 dikey video • Prodüksiyon", done: false },
    { date: "21", month: "ARA", time: "16:00", title: "Luma kampanya yayını", detail: "Story + carousel • 4 varyasyon", done: false },
    { date: "24", month: "ARA", time: "13:30", title: "Mori arama reklamları", detail: "Metin onayı • 6 başlık", done: false },
    { date: "27", month: "ARA", time: "10:00", title: "Forma yıl sonu kurgusu", detail: "Video kurgu • 2 format", done: true }
  ];
  const tasks = JSON.parse(localStorage.getItem("noir-tasks-v1") || "null") || defaultTasks;
  return `<div class="view-heading"><div><p class="eyebrow">İÇERİK ÜRETİMİ</p><h2>Kreatif stüdyo</h2><p>Fikirden yayına: ekibin içerik teslimlerini ve onay adımlarını takip et.</p></div><button class="primary-btn" data-action="add-task">Teslim ekle <b>+</b></button></div>
    <div class="studio-banner"><span class="studio-index">BU HAFTA / ${String(tasks.filter((task) => !task.done).length).padStart(2, "0")}</span><h3>İyi fikir, iyi bir üretim planıyla hayata geçer.</h3><span>ÇEKİM • TASARIM • METİN • ONAY</span></div>
    <form class="task-create-form" id="taskCreateForm" hidden><label>Teslim adı<input name="title" required placeholder="Örn. Lansman videosu"></label><label>Tarih<input name="date" type="date" required></label><label>Saat<input name="time" type="time" value="10:00"></label><button class="primary-btn" type="submit">Teslimi ekle <b>+</b></button></form>
    <div class="task-list" id="taskList"></div>`;
}

function renderTasks() {
  const list = document.getElementById("taskList");
  if (!list) return;
  const defaultTasks = [
    { date: "18", month: "ARA", time: "11:00", title: "Vento Reels çekimi", detail: "3 dikey video • Prodüksiyon", done: false },
    { date: "21", month: "ARA", time: "16:00", title: "Luma kampanya yayını", detail: "Story + carousel • 4 varyasyon", done: false },
    { date: "24", month: "ARA", time: "13:30", title: "Mori arama reklamları", detail: "Metin onayı • 6 başlık", done: false },
    { date: "27", month: "ARA", time: "10:00", title: "Forma yıl sonu kurgusu", detail: "Video kurgu • 2 format", done: true }
  ];
  const tasks = JSON.parse(localStorage.getItem("noir-tasks-v1") || "null") || defaultTasks;
  list.innerHTML = tasks.map((task, index) => `<article class="task-row"><span class="date-box"><b>${escapeHTML(task.date)}</b><small>${escapeHTML(task.month)}</small></span><div class="task-copy"><small>${escapeHTML(task.time)} • ${escapeHTML(task.detail)}</small><strong>${escapeHTML(task.title)}</strong></div><label class="task-check"><input type="checkbox" data-task="${index}" ${task.done ? "checked" : ""}><span>${task.done ? "Tamamlandı" : "Tamamlandı olarak işaretle"}</span></label></article>`).join("");
}

function renderMediaView() {
  const planIsSaved = Boolean(localStorage.getItem(planStorageKey));
  const savedPlan = JSON.parse(localStorage.getItem(planStorageKey) || '{"meta":45,"google":30,"tiktok":15,"youtube":10}');
  const channels = [
    ["meta", "Meta Ads", "Instagram & Facebook", savedPlan.meta],
    ["google", "Google Ads", "Arama • Görüntülü • YouTube", savedPlan.google],
    ["tiktok", "TikTok Ads", "Kısa video • Creator içerikleri", savedPlan.tiktok],
    ["youtube", "YouTube Ads", "Video erişimi ve yeniden pazarlama", savedPlan.youtube]
  ];
  return `<div class="view-heading"><div><p class="eyebrow">BÜTÇE DAĞILIMI</p><h2>Medya planı</h2><p>Kanal bazında yatırım oranlarını ayarla; toplamın %100 olmasını sağlayıp planı kaydet.</p></div><button class="primary-btn" data-action="save-media-plan">Planı kaydet <b>✓</b></button></div>
    <div class="plan-summary"><span>TOPLAM AYLIK MEDYA BÜTÇESİ<strong id="planTotal">₺428.000</strong></span><span>PLAN DÖNEMİ<strong>17 Ara – 17 Oca</strong></span><span>PLAN DURUMU<strong id="planStatus">${planIsSaved ? "Kaydedildi" : "Taslak"}</strong></span></div>
    <div class="channel-plan">${channels.map(([id, name, description, value]) => `<label class="channel-row"><span class="channel-monogram">${escapeHTML(name.slice(0, 2).toUpperCase())}</span><span class="channel-description"><strong>${name}</strong><small>${description}</small></span><input type="range" min="0" max="100" value="${Number(value)}" data-channel="${id}" aria-label="${name} bütçe payı"><output data-output="${id}">${Number(value)}%</output><b data-amount="${id}">₺${Math.round(428000 * Number(value) / 100).toLocaleString("tr-TR")}</b></label>`).join("")}</div>
    <p class="plan-hint" id="planHint">Kanal paylarını düzenle. Kaydedebilmek için toplam dağılım %100 olmalı.</p>`;
}

function renderReportsView() {
  const totalDaily = campaigns.reduce((sum, campaign) => sum + Number(campaign.budget || 0), 0);
  return `<div class="view-heading"><div><p class="eyebrow">ÖLÇÜMLE • ÖĞREN • İYİLEŞTİR</p><h2>Performans raporları</h2><p>Kampanya portföyünün mevcut görünümü. Veriler tarayıcındaki kayıtlı kampanyalara göre hesaplanır.</p></div><button class="primary-btn" data-action="export-report">CSV indir <b>↓</b></button></div>
    <div class="report-kpis"><article><small>TOPLAM KAMPANYA</small><strong>${campaigns.length}</strong><span>Kayıtlı kampanya</span></article><article><small>GÜNLÜK YATIRIM</small><strong>₺${totalDaily.toLocaleString("tr-TR")}</strong><span>Planlanan toplam bütçe</span></article><article><small>AKTİF İŞLER</small><strong>${campaigns.filter((campaign) => campaign.status === "Devam Ediyor").length}</strong><span>Yayında veya üretimde</span></article></div>
    <article class="panel report-table-panel"><div class="panel-header"><div><p class="eyebrow">PORTFÖY</p><h2>Kampanya özeti</h2></div><button class="text-btn" data-action="print-report">Yazdır / PDF →</button></div><div class="report-table"><div class="report-table-row report-table-head"><span>KAMPANYA</span><span>KANAL</span><span>DURUM</span><span>GÜNLÜK BÜTÇE</span></div>${campaigns.map((campaign) => `<button class="report-table-row" data-campaign-id="${escapeHTML(campaign.id)}"><span><strong>${escapeHTML(campaign.name)}</strong><small>${escapeHTML(campaign.brand)}</small></span><span>${escapeHTML(campaign.channel)}</span><span>${escapeHTML(campaign.status)}</span><b>₺${Number(campaign.budget).toLocaleString("tr-TR")}</b></button>`).join("")}</div></article>`;
}

function renderClientsView() {
  const brands = [...new Map(campaigns.map((campaign) => [campaign.brand.toLocaleLowerCase("tr-TR"), campaign])).values()];
  const briefs = JSON.parse(localStorage.getItem(briefStorageKey) || "[]");
  return `<div class="view-heading"><div><p class="eyebrow">İŞ ORTAKLIKLARI</p><h2>Müşteri portföyü</h2><p>NOIR’ın birlikte ürettiği markalar ve devam eden işler.</p></div><button class="primary-btn" data-action="new-brief">Yeni iş birliği <b>+</b></button></div>
    <div class="client-grid">${brands.map((campaign, index) => `<article class="client-card"><span class="client-number">0${index + 1}</span><span class="client-mark">${escapeHTML(initials(campaign.brand))}</span><h3>${escapeHTML(campaign.brand)}</h3><p>${campaigns.filter((item) => item.brand === campaign.brand).length} kampanya • ${escapeHTML(campaign.channel)}</p><button class="text-btn" data-campaign-id="${escapeHTML(campaign.id)}">Marka çalışmalarını gör →</button></article>`).join("") || `<div class="empty-state"><strong>Henüz müşteri eklenmemiş.</strong><span>Yeni iş birliği brief’i ile portföyünü oluşturmaya başla.</span></div>`}</div>
    <div class="client-note"><strong>İyi iş, iyi ortaklıkla başlar.</strong><span>Yeni marka için brief oluştur; kayıtlı talepler bu tarayıcıdaki gelen kutusunda görünür.</span><button class="text-btn" data-action="new-brief">İş birliği brief’i oluştur →</button></div>
    <section class="brief-inbox"><div class="panel-header"><div><p class="eyebrow">YENİ İŞ FIRSATLARI</p><h2>Gelen brief’ler <span class="brief-count">${briefs.length}</span></h2></div></div>${briefs.length ? briefs.map((brief) => `<article class="brief-row"><span class="client-mark">${escapeHTML(initials(brief.brand))}</span><span><strong>${escapeHTML(brief.name)}</strong><small>${escapeHTML(brief.brand)} • ${escapeHTML(brief.email)}</small><p>${escapeHTML(brief.message)}</p></span><button class="text-btn danger-text" data-action="delete-brief" data-id="${escapeHTML(brief.id)}">Kaldır</button></article>`).join("") : `<p class="brief-empty">Henüz yeni brief yok. Yeni talepler bu cihazda burada listelenir.</p>`}</section>`;
}

function renderAboutView() {
  return `<section class="about-hero"><p class="agency-kicker">BAĞIMSIZ REKLAM AJANSI • İSTANBUL</p><h2>İyi fikir, sadece güzel görünmez.<br><em>İşleri ileri taşır.</em></h2><p>NOIR Creative Co.; marka stratejisini, yaratıcı üretimi ve performans pazarlamasını aynı masada buluşturan bağımsız bir yaratıcı iş ortağıdır.</p><button class="primary-btn" data-action="new-brief">Birlikte çalışalım <b>→</b></button><span class="about-hero-index">N° 01 / INDEPENDENT BY DESIGN</span></section>
    <section class="about-story"><div class="about-section-label"><span>01</span><p>HAKKIMIZDA</p></div><div><h3>Merakla başlar.<br>Net bir fikirle şekillenir.</h3><p>NOIR, markaların yalnızca daha fazla görünür olmasına değil, doğru kişiler için anlamlı hale gelmesine yardımcı olmak için kuruldu. Her projeye önce dinleyerek, araştırarak ve doğru soruları sorarak başlarız. Çünkü etkili reklam, hedef kitleyi ve iş hedefini gerçekten anlamadan üretilemez.</p><p>Bağımsız yapımız; markaya göre doğru uzmanları bir araya getirmemizi, hızlı karar almamızı ve süreci baştan sona sahiplenmemizi sağlar. Büyük ya da küçük her işte aynı yaklaşım: açık iletişim, güçlü fikir ve sonuçları takip eden üretim.</p></div></section>
    <section class="about-principles"><div class="about-section-label"><span>02</span><p>NASIL DÜŞÜNÜRÜZ</p></div><div class="principle-grid"><article><span>01 / İÇGÖRÜ</span><h3>Önce dinleriz.</h3><p>Markanın hedefini, müşterinin ihtiyacını ve kategorinin gerçeklerini anlamadan fikre atlamayız.</p></article><article><span>02 / FİKİR</span><h3>Sonra sadeleştiririz.</h3><p>İçgörüden çıkan fikri, insanların anlayacağı ve hatırlayacağı net bir marka anlatısına dönüştürürüz.</p></article><article><span>03 / ETKİ</span><h3>Sonucu birlikte izleriz.</h3><p>Yayına çıktıktan sonra işi bırakmayız. Ölçer, öğrenir, optimize eder ve öğrendiklerimizi paylaşırız.</p></article></div></section>
    <section class="about-process"><div class="about-section-label"><span>03</span><p>ÇALIŞMA MODELİ</p></div><div class="process-list"><article><b>01</b><div><h3>Keşif & brief</h3><p>İhtiyacı, hedef kitleyi, başarı ölçütlerini ve takvimi birlikte netleştiririz.</p></div><span>DOĞRU SORU</span></article><article><b>02</b><div><h3>Strateji & yön</h3><p>Konumlandırmayı, mesajı, kanal rolünü ve yaratıcı yönü tek bir plana bağlarız.</p></div><span>ORTAK YÖN</span></article><article><b>03</b><div><h3>Üretim & yayına alma</h3><p>İçerikleri platforma göre üretir, onay adımlarını yönetir ve kampanyayı yayına hazırlarız.</p></div><span>İYİ ÜRETİM</span></article><article><b>04</b><div><h3>Ölçüm & gelişim</h3><p>Performansı hedeflere göre değerlendirir, iyileştirme fırsatlarını açıkça raporlarız.</p></div><span>SÜREKLİ ETKİ</span></article></div></section>
    <section class="about-services" id="aboutServices"><div class="about-section-label"><span>04</span><p>UZMANLIK ALANLARI</p></div><div class="about-service-grid"><article><small>STRATEJİ</small><h3>Marka & iletişim</h3><p>Marka konumlandırma, kampanya stratejisi, hedef kitle içgörüsü, iletişim dili ve lansman planlaması.</p></article><article><small>KREATİF</small><h3>İçerik & prodüksiyon</h3><p>Kampanya konsepti, sosyal medya içerikleri, reklam filmi, fotoğraf, kısa video ve metin yazarlığı.</p></article><article><small>PERFORMANS</small><h3>Medya & optimizasyon</h3><p>Dijital medya planlama, reklam hesabı yönetimi, yaratıcı testler, dönüşüm takibi ve raporlama.</p></article><article><small>DİJİTAL</small><h3>Deneyim & büyüme</h3><p>Landing page yönlendirmesi, içerik akışları, kullanıcı yolculuğu ve büyüme denemeleri.</p></article></div></section>
    <section class="about-values"><div class="about-section-label"><span>05</span><p>İLKELERİMİZ</p></div><div><p>Şeffaflık. İş birliği. Merak. Sorumluluk.</p><small>Gereksiz karmaşa değil, markanın ihtiyacına uygun çözüm. Söz değil, takip edilebilir iş. Her projede bu standardı koruruz.</small></div></section>
    <section class="about-cta"><p class="eyebrow">YENİ BİR BAŞLANGIÇ</p><h3>Markan için sıradaki iyi fikri<br>birlikte bulalım.</h3><button class="primary-btn" data-action="new-brief">NOIR’a brief gönder <b>→</b></button></section>`;
}

function renderSettingsView() {
  const profileName = localStorage.getItem("noir-profile-name") || "Dila Şahin";
  return `<div class="view-heading"><div><p class="eyebrow">KİŞİSELLEŞTİR</p><h2>Ajans ayarları</h2><p>Profil bilgilerini ve bu cihazdaki uygulama tercihlerini düzenle.</p></div></div>
    <form class="settings-form" id="settingsForm"><label>Görünen ad<input name="profileName" value="${escapeHTML(profileName)}" required></label><label>Rol<select name="role"><option>Kreatif Direktör</option><option>Marka Stratejisti</option><option>Medya Planlamacı</option><option>Hesap Yöneticisi</option></select></label><label class="settings-check"><input name="compact" type="checkbox" ${localStorage.getItem("noir-compact") === "true" ? "checked" : ""}> Daha sıkı kart görünümü</label><div class="settings-actions"><button class="primary-btn" type="submit">Ayarları kaydet <b>✓</b></button><button class="text-btn" type="button" data-action="reset-demo">Demo verilerini sıfırla</button></div></form>
    <article class="settings-info"><p class="eyebrow">VERİLERİN</p><h3>Bu cihazda saklanır.</h3><p>Bu prototip kampanyaları, brief’leri ve medya planı tercihlerini tarayıcının yerel depolamasında tutar. Sunucuya veya reklam platformlarına veri gönderilmez.</p></article>`;
}

function openModal(title = "Reklam Kampanyası Oluştur", briefMode = false) {
  isBriefMode = briefMode;
  const detail = document.getElementById("modalDetail");
  detail.hidden = true;
  detail.innerHTML = "";
  projectForm.hidden = false;
  projectForm.reset();
  document.getElementById("modalTitle").textContent = title;
  modalBackdrop.querySelector(".modal-head .eyebrow").textContent = briefMode ? "AJANS İŞ BİRLİĞİ" : "YENİ KAMPANYA";
  modalBackdrop.querySelector(".submit-btn").childNodes[0].textContent = briefMode ? "Brief’i gönder " : "Kampanyayı Oluştur ";
  projectForm.querySelectorAll(".brief-only").forEach((label) => {
    label.hidden = !briefMode;
    const input = label.querySelector("input, textarea");
    input.required = briefMode;
  });
  const budgetInput = projectForm.querySelector('[name="budget"]');
  budgetInput.closest("label").hidden = briefMode;
  budgetInput.required = !briefMode;
  projectForm.querySelector('[name="channel"]').closest("label").hidden = briefMode;
  modalBackdrop.classList.add("open");
  modalBackdrop.setAttribute("aria-hidden", "false");
  projectForm.querySelector('[name="name"]').focus();
}

function closeModal() {
  modalBackdrop.classList.remove("open");
  modalBackdrop.setAttribute("aria-hidden", "true");
}

function openCampaignDetails(id) {
  const campaign = campaigns.find((item) => item.id === id);
  if (!campaign) return;
  isBriefMode = false;
  projectForm.hidden = true;
  const detail = document.getElementById("modalDetail");
  detail.hidden = false;
  detail.innerHTML = `<div class="campaign-detail"><div class="detail-brand">${escapeHTML(initials(campaign.brand))}</div><p class="eyebrow">${escapeHTML(campaign.brand)} • ${escapeHTML(campaign.channel)}</p><p class="detail-status"><span class="status ${statusClass(campaign.status)}">${escapeHTML(campaign.status)}</span></p><p>${escapeHTML(campaign.note || "Bu kampanya için ek bir not girilmedi.")}</p><div class="detail-stats"><span>GÜNLÜK BÜTÇE<strong>₺${Number(campaign.budget).toLocaleString("tr-TR")}</strong></span><span>SON TARİH<strong>${escapeHTML(campaign.date || "Planlanıyor")}</strong></span></div><div class="detail-actions"><button class="primary-btn" data-action="toggle-campaign-status" data-id="${escapeHTML(campaign.id)}">Durumu değiştir <b>↻</b></button><button class="text-btn danger-text" data-action="delete-campaign" data-id="${escapeHTML(campaign.id)}">Kampanyayı sil</button></div></div>`;
  document.getElementById("modalTitle").textContent = campaign.name;
  modalBackdrop.querySelector(".modal-head .eyebrow").textContent = "KAMPANYA DETAYI";
  modalBackdrop.classList.add("open");
  modalBackdrop.setAttribute("aria-hidden", "false");
}

function closePopovers() {
  document.getElementById("notificationPopover").hidden = true;
  document.getElementById("profilePopover").hidden = true;
}

navItems.forEach((item) => item.addEventListener("click", () => routeTo(item.dataset.view)));

document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  routeTo("Kampanya Özeti");
});

document.getElementById("newProjectButton").addEventListener("click", () => {
  if (activeView === "Hakkında" || activeView === "Müşteriler") openModal("Yeni İş Birliği Brief’i", true);
  else openModal();
});
document.getElementById("closeModal").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
    closePopovers();
  }
});

projectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(projectForm);
  const name = String(form.get("name") || "").trim();
  const brand = String(form.get("brand") || "").trim();
  if (!name || !brand) return;

  if (isBriefMode) {
    const briefs = JSON.parse(localStorage.getItem(briefStorageKey) || "[]");
    briefs.unshift({ id: `brief-${Date.now()}`, name, brand, email: String(form.get("email") || "").trim(), message: String(form.get("message") || "").trim(), createdAt: new Date().toISOString() });
    localStorage.setItem(briefStorageKey, JSON.stringify(briefs));
    closeModal();
    showToast("Brief bu tarayıcıya kaydedildi; sunucu bağlantısı olmadığı için dışarı iletilmedi.");
    projectForm.reset();
    return;
  }

  const budget = Number(form.get("budget"));
  if (!Number.isFinite(budget) || budget <= 0) {
    projectForm.querySelector('[name="budget"]').focus();
    showToast("Günlük bütçe 0’dan büyük olmalı.");
    return;
  }

  const campaign = {
    id: `campaign-${Date.now()}`,
    name,
    brand,
    channel: String(form.get("channel")),
    budget,
    status: "Devam Ediyor",
    note: "Yeni kampanya • Detayları güncellenebilir.",
    date: "Planlanıyor"
  };
  campaigns.unshift(campaign);
  saveCampaigns();
  renderDashboard();
  if (activeView === "Kampanyalar") renderCampaignGrid(document.getElementById("campaignSearch")?.value || "", document.getElementById("campaignStatusFilter")?.value || "");
  closeModal();
  projectForm.reset();
  showToast(`“${name}” kampanyası kaydedildi.`);
});

document.getElementById("notificationButton").addEventListener("click", (event) => {
  event.stopPropagation();
  const popover = document.getElementById("notificationPopover");
  const willOpen = popover.hidden;
  closePopovers();
  popover.hidden = !willOpen;
});

document.getElementById("profileButton").addEventListener("click", (event) => {
  event.stopPropagation();
  const popover = document.getElementById("profilePopover");
  const willOpen = popover.hidden;
  closePopovers();
  popover.hidden = !willOpen;
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".popover") && !event.target.closest("#notificationButton") && !event.target.closest("#profileButton")) closePopovers();
});

document.getElementById("periodButton").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const periods = ["Son 6 Ay", "Son 3 Ay", "Bu Yıl"];
  const current = button.dataset.period || periods[0];
  const next = periods[(periods.indexOf(current) + 1) % periods.length];
  button.dataset.period = next;
  button.innerHTML = `${next} <span>⌄</span>`;
  const chartSets = {
    "Son 6 Ay": {
      path: "M0 174 C55 160,75 148,110 151 S175 125,220 132 S285 95,330 104 S395 68,440 78 S505 52,550 58 S610 28,660 36",
      months: ["Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
      points: [[110,151],[220,132],[330,104],[440,78],[550,58],[660,36]]
    },
    "Son 3 Ay": {
      path: "M0 164 C55 152,80 156,110 136 S170 148,220 113 S280 120,330 91 S390 102,440 65 S500 83,550 47 S610 61,660 24",
      months: ["Eki", "Kas", "Ara"],
      points: [[110,136],[330,91],[550,47]]
    },
    "Bu Yıl": {
      path: "M0 190 C45 177,72 174,110 165 S180 153,220 137 S290 130,330 108 S400 95,440 79 S510 67,550 49 S615 37,660 18",
      months: ["Oca", "Mar", "May", "Tem", "Eyl", "Ara"],
      points: [[110,165],[220,137],[330,108],[440,79],[550,49],[660,18]]
    }
  }[next];
  document.querySelector(".chart .line").setAttribute("d", chartSets.path);
  document.querySelector(".chart .area").setAttribute("d", `${chartSets.path} L660 210 L0 210 Z`);
  document.querySelector(".chart .dots").innerHTML = chartSets.points.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="4"/>`).join("");
  document.querySelector(".chart-x").innerHTML = chartSets.months.map((month) => `<span>${month}</span>`).join("");
  document.querySelector(".chart svg").setAttribute("aria-label", `${next} reklam geliri grafiği`);
  showToast(`Grafik dönemi: ${next}`);
});

document.getElementById("viewAllButton").addEventListener("click", () => routeTo("Kampanyalar"));
document.getElementById("calendarButton").addEventListener("click", () => routeTo("Kreatif Stüdyo"));
document.getElementById("servicesButton").addEventListener("click", () => {
  document.querySelector("#agencyServices").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("contactAgencyButton").addEventListener("click", () => openModal("Yeni İş Birliği Brief’i", true));

document.getElementById("dashboardContent").addEventListener("click", (event) => {
  const campaignRow = event.target.closest("[data-campaign-id]");
  const eventCard = event.target.closest("[data-event]");
  if (campaignRow) openCampaignDetails(campaignRow.dataset.campaignId);
  if (eventCard) {
    routeTo("Kreatif Stüdyo");
    showToast(`${eventCard.dataset.event} teslimi seçildi.`);
  }
});

viewContent.addEventListener("input", (event) => {
  if (event.target.id === "campaignSearch") renderCampaignGrid(event.target.value, document.getElementById("campaignStatusFilter").value);
  if (event.target.matches("[data-channel]")) updateMediaPlan();
});

viewContent.addEventListener("change", (event) => {
  if (event.target.id === "campaignStatusFilter") renderCampaignGrid(document.getElementById("campaignSearch").value, event.target.value);
  if (event.target.matches("[data-channel]")) updateMediaPlan();
});

viewContent.addEventListener("submit", (event) => {
  if (event.target.id !== "settingsForm") return;
  event.preventDefault();
  const data = new FormData(event.target);
  const name = String(data.get("profileName")).trim();
  if (!name) return;
  localStorage.setItem("noir-profile-name", name);
  localStorage.setItem("noir-profile-role", String(data.get("role")));
  localStorage.setItem("noir-compact", data.has("compact") ? "true" : "false");
  document.querySelector(".profile-copy strong").textContent = name;
  document.querySelector(".profile-copy small").textContent = String(data.get("role"));
  document.querySelector(".avatar").textContent = initials(name);
  document.body.classList.toggle("compact-mode", data.has("compact"));
  showToast("Ayarlar kaydedildi.");
});

function updateMediaPlan() {
  const ranges = [...viewContent.querySelectorAll("[data-channel]")];
  const total = ranges.reduce((sum, input) => sum + Number(input.value), 0);
  const savedPlan = JSON.parse(localStorage.getItem(planStorageKey) || "null");
  const currentPlan = Object.fromEntries(ranges.map((input) => [input.dataset.channel, Number(input.value)]));
  const matchesSaved = savedPlan && Object.keys(currentPlan).every((channel) => savedPlan[channel] === currentPlan[channel]);
  ranges.forEach((input) => {
    const value = Number(input.value);
    viewContent.querySelector(`[data-output="${input.dataset.channel}"]`).textContent = `${value}%`;
    viewContent.querySelector(`[data-amount="${input.dataset.channel}"]`).textContent = `₺${Math.round(428000 * value / 100).toLocaleString("tr-TR")}`;
  });
  document.getElementById("planHint").textContent = total === 100
    ? "Dağılım %100. Planı kaydetmeye hazırsın."
    : `Toplam dağılım %${total}. Kaydetmek için toplamı %100 yap.`;
  document.getElementById("planHint").classList.toggle("valid-hint", total === 100);
  document.querySelector('[data-action="save-media-plan"]').disabled = total !== 100;
  document.getElementById("planStatus").textContent = matchesSaved ? "Kaydedildi" : "Taslak";
}

function handleAction(button) {
  const action = button.dataset.action;
  if (action === "new-campaign") openModal();
  if (action === "new-brief") openModal("Yeni İş Birliği Brief’i", true);
  if (action === "clear-campaign-filters") {
    document.getElementById("campaignSearch").value = "";
    document.getElementById("campaignStatusFilter").value = "";
    renderCampaignGrid();
  }
  if (action === "save-media-plan") {
    const ranges = [...viewContent.querySelectorAll("[data-channel]")];
    const plan = Object.fromEntries(ranges.map((input) => [input.dataset.channel, Number(input.value)]));
    if (Object.values(plan).reduce((sum, value) => sum + value, 0) !== 100) return;
    localStorage.setItem(planStorageKey, JSON.stringify(plan));
    document.getElementById("planStatus").textContent = "Kaydedildi";
    showToast("Medya planı bu cihazda kaydedildi.");
  }
  if (action === "export-report") exportReport();
  if (action === "print-report") window.print();
  if (action === "toggle-campaign-status") {
    const campaign = campaigns.find((item) => item.id === button.dataset.id);
    if (campaign) {
      campaign.status = campaign.status === "Devam Ediyor" ? "İncelemede" : campaign.status === "İncelemede" ? "Tamamlandı" : "Devam Ediyor";
      saveCampaigns();
      renderDashboard();
      navItems.forEach((item) => {
        item.setAttribute("aria-label", item.dataset.view);
        item.title = item.dataset.view;
      });
      closeModal();
      if (activeView === "Kampanyalar") routeTo("Kampanyalar", { keepScroll: true });
      showToast(`Kampanya durumu: ${campaign.status}`);
    }
  }
  if (action === "delete-campaign") {
    const campaign = campaigns.find((item) => item.id === button.dataset.id);
    if (campaign && window.confirm(`“${campaign.name}” kampanyası silinsin mi?`)) {
      campaigns = campaigns.filter((item) => item.id !== campaign.id);
      saveCampaigns();
      renderDashboard();
      closeModal();
      if (activeView === "Kampanyalar") routeTo("Kampanyalar", { keepScroll: true });
      showToast("Kampanya silindi.");
    }
  }
  if (action === "delete-brief") {
    const briefs = JSON.parse(localStorage.getItem(briefStorageKey) || "[]");
    const updatedBriefs = briefs.filter((brief) => brief.id !== button.dataset.id);
    localStorage.setItem(briefStorageKey, JSON.stringify(updatedBriefs));
    routeTo("Müşteriler", { keepScroll: true });
    showToast("Brief gelen kutusundan kaldırıldı.");
  }
  if (action === "clear-notifications") {
    document.querySelector(".notification-dot").hidden = true;
    document.querySelectorAll(".notification-mark").forEach((mark) => mark.classList.add("read"));
    showToast("Tüm bildirimler okundu olarak işaretlendi.");
  }
  if (action === "profile-help") {
    closePopovers();
    routeTo("Hakkında");
    showToast("Hizmetler ve çalışma modelimiz burada.");
  }
  if (action === "add-task") {
    const form = document.getElementById("taskCreateForm");
    form.hidden = !form.hidden;
    if (!form.hidden) form.querySelector('[name="title"]').focus();
  }
  if (action === "reset-demo" && window.confirm("Kaydedilmiş kampanya, brief ve medya planı verileri silinsin mi?")) {
    localStorage.removeItem(campaignStorageKey);
    localStorage.removeItem(briefStorageKey);
    localStorage.removeItem(planStorageKey);
    localStorage.removeItem("noir-tasks-v1");
    localStorage.removeItem("noir-profile-name");
    localStorage.removeItem("noir-profile-role");
    localStorage.removeItem("noir-compact");
    campaigns = initialCampaigns.map((campaign) => ({ ...campaign }));
    document.querySelector(".profile-copy strong").textContent = "Dila Şahin";
    document.querySelector(".profile-copy small").textContent = "Kreatif Direktör";
    document.querySelector(".avatar").textContent = "DS";
    document.body.classList.remove("compact-mode");
    renderDashboard();
    routeTo("Ayarlar");
    showToast("Demo verileri sıfırlandı.");
  }
}

viewContent.addEventListener("click", (event) => {
  const campaignButton = event.target.closest("[data-campaign-id]");
  const actionButton = event.target.closest("[data-action]");
  const viewButton = event.target.closest("[data-view]");
  if (campaignButton) openCampaignDetails(campaignButton.dataset.campaignId);
  else if (actionButton) handleAction(actionButton);
  else if (viewButton) routeTo(viewButton.dataset.view);
});

modalBackdrop.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) handleAction(actionButton);
});

viewContent.addEventListener("submit", (event) => {
  if (event.target.id !== "taskCreateForm") return;
  event.preventDefault();
  const data = new FormData(event.target);
  const title = String(data.get("title")).trim();
  const dateValue = String(data.get("date"));
  if (!title || !dateValue) return;
  const date = new Date(`${dateValue}T00:00:00`);
  const tasks = JSON.parse(localStorage.getItem("noir-tasks-v1") || "null") || [
    { date: "18", month: "ARA", time: "11:00", title: "Vento Reels çekimi", detail: "3 dikey video • Prodüksiyon", done: false },
    { date: "21", month: "ARA", time: "16:00", title: "Luma kampanya yayını", detail: "Story + carousel • 4 varyasyon", done: false },
    { date: "24", month: "ARA", time: "13:30", title: "Mori arama reklamları", detail: "Metin onayı • 6 başlık", done: false },
    { date: "27", month: "ARA", time: "10:00", title: "Forma yıl sonu kurgusu", detail: "Video kurgu • 2 format", done: true }
  ];
  tasks.push({
    date: String(date.getDate()).padStart(2, "0"),
    month: date.toLocaleDateString("tr-TR", { month: "short" }).replace(".", "").toLocaleUpperCase("tr-TR"),
    time: String(data.get("time") || "10:00"),
    title,
    detail: "Yeni kreatif teslim • NOIR ekibi",
    done: false
  });
  localStorage.setItem("noir-tasks-v1", JSON.stringify(tasks));
  routeTo("Kreatif Stüdyo", { keepScroll: true });
  showToast(`“${title}” teslimi eklendi.`);
});

viewContent.addEventListener("change", (event) => {
  if (!event.target.matches("[data-task]")) return;
  const tasks = JSON.parse(localStorage.getItem("noir-tasks-v1") || "null") || [
    { date: "18", month: "ARA", time: "11:00", title: "Vento Reels çekimi", detail: "3 dikey video • Prodüksiyon", done: false },
    { date: "21", month: "ARA", time: "16:00", title: "Luma kampanya yayını", detail: "Story + carousel • 4 varyasyon", done: false },
    { date: "24", month: "ARA", time: "13:30", title: "Mori arama reklamları", detail: "Metin onayı • 6 başlık", done: false },
    { date: "27", month: "ARA", time: "10:00", title: "Forma yıl sonu kurgusu", detail: "Video kurgu • 2 format", done: true }
  ];
  tasks[Number(event.target.dataset.task)].done = event.target.checked;
  localStorage.setItem("noir-tasks-v1", JSON.stringify(tasks));
  event.target.nextElementSibling.textContent = event.target.checked ? "Tamamlandı" : "Tamamlandı olarak işaretle";
  showToast(event.target.checked ? "Teslim tamamlandı olarak işaretlendi." : "Teslim yeniden yapılacaklara alındı.");
});

document.getElementById("notificationPopover").addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]");
  const route = event.target.closest("[data-view]");
  if (action) handleAction(action);
  if (route) routeTo(route.dataset.view);
});

document.getElementById("profilePopover").addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]");
  const route = event.target.closest("[data-view]");
  if (action) handleAction(action);
  if (route) routeTo(route.dataset.view);
});

function exportReport() {
  const rows = [["Kampanya", "Marka", "Kanal", "Durum", "Günlük bütçe (TRY)"], ...campaigns.map((campaign) => [campaign.name, campaign.brand, campaign.channel, campaign.status, campaign.budget])];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "noir-kampanya-raporu.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Kampanya raporu indiriliyor.");
}

document.getElementById("servicesButton").addEventListener("click", () => {
  document.querySelector("#agencyServices").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("contactAgencyButton").addEventListener("click", () => openModal("Yeni İş Birliği Brief’i", true));

renderDashboard();
const savedName = localStorage.getItem("noir-profile-name");
const savedRole = localStorage.getItem("noir-profile-role");
if (savedName) {
  document.querySelector(".profile-copy strong").textContent = savedName;
  document.querySelector(".avatar").textContent = initials(savedName);
}
if (savedRole) document.querySelector(".profile-copy small").textContent = savedRole;
document.body.classList.toggle("compact-mode", localStorage.getItem("noir-compact") === "true");
