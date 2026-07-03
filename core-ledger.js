/* ============================================================
   CORE-LEDGER.JS — Mesin Pencatatan untuk App Tipe "Manual Debit/Kredit" (Lego Brick #6)
   v2 — tambahan: (1) field selain subjek/debit/kredit/petugas yang
   dikirim ke tambahEntry()/editEntry() sekarang ikut disimpan apa
   adanya (sebelumnya di-drop diam-diam) — supaya app dengan kolom
   tambahan (mis. 'detail','ket' di app RO) tetap bisa pakai modul
   ini tanpa kehilangan data. (2) fungsi baru sisipkanEntry() untuk
   kebutuhan fitur "undo hapus". Perilaku lama TIDAK berubah untuk
   app yang cuma kirim subjek/debit/kredit/petugas.
   ------------------------------------------------------------
   Dipakai oleh: app bertipe seperti RO — user isi form manual
   (subjek, nominal debit ATAU kredit, petugas), tiap entry langsung
   mempengaruhi saldo jalan.

   Sama seperti core-cart.js: ini "otak"-nya saja, bukan tampilan.
   Anda tetap desain form & daftar entry sendiri di HTML.

   CARA PAKAI:
   1. <script src="core-ledger.js"></script>
   2. Saat app mulai, beri tahu saldo awal hari ini (dari arsip kemarin,
      atau 0 kalau belum ada):
        CoreLedger.init({ saldoAwal: 250000, entries: [] });
        // entries: array entry yang sudah ada hari ini (kalau reload app)

   3. Tambah entry baru — HANYA salah satu dari debit/kredit yang boleh diisi:
        const hasil = CoreLedger.tambahEntry({
          subjek: 'Pembelian gas',
          debit: 0,
          kredit: 50000,
          petugas: 'Budi'
        });
        if(!hasil.ok){ toast(hasil.pesan); return; } // mis. keduanya kosong/keduanya terisi

   4. Hapus / edit entry:
        CoreLedger.hapusEntry(index);
        CoreLedger.editEntry(index, { subjek:'...', debit:0, kredit:60000, petugas:'Budi' });

   5. Ambil data buat ditampilkan:
        CoreLedger.getEntries()       // array semua entry, masing-masing sudah ada field "saldo"
        CoreLedger.getRingkasan()
        // -> { totalDebit, totalKredit, saldoAkhir, saldoAwal, jumlahEntry, petugasTerakhir }

   Aturan validasi debit/kredit (diambil dari app RO Anda — dipertahankan
   supaya kebiasaan input staf tidak berubah):
   - Tidak boleh kedua field kosong
   - Tidak boleh kedua field terisi sekaligus
   - Nominal harus > 0
   ============================================================ */
(function(){

  let saldoAwal = 0;
  let entries = [];

  function init(opts){
    opts = opts || {};
    saldoAwal = opts.saldoAwal || 0;
    entries = opts.entries || [];
    hitungUlangSaldo();
  }

  function hitungUlangSaldo(){
    let s = saldoAwal;
    entries.forEach(e=>{ s = s + (e.debit||0) - (e.kredit||0); e.saldo = s; });
  }

  function validasi(debit, kredit){
    const d = Number(debit)||0, k = Number(kredit)||0;
    if(d<=0 && k<=0) return 'Isi salah satu: Debit atau Kredit';
    if(d>0 && k>0) return 'Tidak boleh Debit dan Kredit terisi sekaligus';
    return null;
  }

  function tambahEntry(data){
    data = data || {};
    const err = validasi(data.debit, data.kredit);
    if(err) return { ok:false, pesan: err };
    // (v2) data disebar duluan supaya field APAPUN yang dikirim caller (mis.
    // 'id','detail','ket') ikut tersimpan; lalu field standar ditimpa di atasnya
    // supaya tetap ternormalisasi (trim, dikonversi ke Number, dst).
    const entry = Object.assign({}, data, {
      waktu: new Date().toISOString(),
      subjek: (data.subjek||'').trim(),
      debit: Number(data.debit)||0,
      kredit: Number(data.kredit)||0,
      petugas: data.petugas||''
    });
    entries.push(entry);
    hitungUlangSaldo();
    return { ok:true, entry };
  }

  function editEntry(index, data){
    if(!entries[index]) return { ok:false, pesan:'Entry tidak ditemukan' };
    const err = validasi(data.debit, data.kredit);
    if(err) return { ok:false, pesan: err };
    // (v2) sama seperti tambahEntry — field tambahan dari data ikut disimpan.
    entries[index] = Object.assign({}, entries[index], data, {
      subjek: (data.subjek||'').trim(),
      debit: Number(data.debit)||0,
      kredit: Number(data.kredit)||0,
      petugas: data.petugas || entries[index].petugas
    });
    hitungUlangSaldo();
    return { ok:true, entry: entries[index] };
  }

  function hapusEntry(index){
    if(!entries[index]) return false;
    entries.splice(index,1);
    hitungUlangSaldo();
    return true;
  }

  // (v2) Sisipkan kembali 1 entry utuh (hasil dari hapusEntry sebelumnya) ke
  // posisi index tertentu, lalu hitung ulang saldo berjalan — dipakai utk
  // fitur "undo hapus" tanpa perlu app memanipulasi array internal secara langsung.
  function sisipkanEntry(index, entry){
    entries.splice(index, 0, entry);
    hitungUlangSaldo();
    return entries[index];
  }

  function getEntries(){ return entries; }

  function getRingkasan(){
    const totalDebit = entries.reduce((a,e)=>a+e.debit,0);
    const totalKredit = entries.reduce((a,e)=>a+e.kredit,0);
    const saldoAkhir = saldoAwal + totalDebit - totalKredit;
    const petugasTerakhir = entries.length ? entries[entries.length-1].petugas : '';
    return { totalDebit, totalKredit, saldoAkhir, saldoAwal, jumlahEntry: entries.length, petugasTerakhir };
  }

  window.CoreLedger = {
    init, tambahEntry, editEntry, hapusEntry, sisipkanEntry, getEntries, getRingkasan
  };
})();
