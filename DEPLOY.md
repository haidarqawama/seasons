# Deploy Seasons Coffee — landing page

Pantauan: cukup `git push` ke GitHub → CI/CD di server meng-build ulang
container dan me-restart-nya otomatis. Tidak ada perintah manual setelah
setup pertama selesai.

## Arsitektur

```
push ke master
   └─ GitHub Actions (runner self-hosted di server)
        └─ docker compose build + up -d
             └─ container seasons-web (Next.js, port 3000)
                  └─ Nginx Proxy Manager (HTTPS) → domain
```

## Setup sekali di GitHub

1. Buat repository **private** (kosong — jangan centang README/gitignore,
   repo lokal sudah punya semuanya).
2. Tambahkan remote & push dari mesin lokal:

   ```bash
   cd "/home/haidar/Documents/iseng 2"
   git remote add origin https://github.com/<username>/<nama-repo>.git
   git push -u origin master
   ```

3. Ambil token runner: **Settings → Actions → Runners → New self-hosted
   runner**, pilih Linux x64. Salin perintah `config.sh` & `svc.sh`
   (ganti `<TOKEN>` dengan token yang tampil).

## Setup sekali di server (`haidar@triple-h`)

```bash
sudo mkdir -p /opt/actions-runner && sudo chown "$USER" /opt/actions-runner
cd /opt/actions-runner
curl -L -o actions-runner.tar.gz \
  https://github.com/actions/runner/releases/download/v2.325.0/actions-runner-linux-x64-2.325.0.tar.gz
tar xzf actions-runner.tar.gz && rm actions-runner.tar.gz

./config.sh --url https://github.com/<username>/<nama-repo>.git \
  --token <TOKEN> --labels self-hosted
sudo ./svc.sh install   # jalan otomatis sebagai service systemd
sudo ./svc.sh start
```

Verifikasi runner: buka halaman Runners di GitHub — statusnya harus
**idle**. Setelah itu push apa pun ke `master`, container ikut update.

## Setup pertama & reverse proxy

```bash
cd /opt/seasons-coffee          # atau lokasi clone repo
docker compose up -d --build
curl -I http://127.0.0.1:3000/  # harus HTTP 200
```

Nginx Proxy Manager (sudah jalan di server):

1. **Proxy Hosts → Add New Proxy Host**.
2. Domain: domain yang diinginkan.
3. Forward → **http://172.17.0.1:3000** (IP Docker bridge ke host).
   Kalau beda, cek dengan `ip route | awk '/docker0/ {print $3}'`.
4. Tab **SSL**: pilih sertifikat Let's Encrypt (minta email bila
   pertama), aktifkan **Force SSL**.
5. Save.

## Perintah berguna

```bash
docker compose logs -f        # log container
docker compose up -d --build  # build manual tanpa CI
docker compose down           # hentikan
docker image prune -f         # bersihkan image lama (CI juga menjalankan ini)
```
