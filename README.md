# Príncep de Pèrsia — Remake Clàssic (HTML5)

Un homenatge i remake jugable al navegador del mític **Prince of Persia (1989)**, fet amb **HTML5 Canvas, JavaScript pur (ES Modules) i Web Audio API**, sense dependències externes i llest per publicar directament a **GitHub Pages**.

## Característiques

* **3 nivells dissenyats a mà** amb canvi d'habitacions clàssic (10×3 caselles):
  1. *Les Masmorres del Palau* — Troba la teva espasa, evita punxes i lloses esquerdades, i venç el primer guàrdia.
  2. *Les Galeries de les Fulles* — Guillotines, abismes de salt en cursa, reixes temporitzades i cripta secreta.
  3. *La Torre del Visir* — Escalada vertical, poció de caiguda lenta (ploma) i duel final contra el Comandant del Visir.
* **Mecàniques fidels a l'original de 1989:**
  * Agafar-se a cornises i enfilar-se (`↑`), o baixar penjat des d'una vora (`↓`) sense prendre mal.
  * **Pas prudent (`Shift`)** per travessar punxes i acostar-se a les vores amb seguretat.
  * **Duels d'espasa** amb parada/bloqueig (`↑`), espurnes i contraatac (`F` / `Shift`).
  * Lloses inestables que cauen i fins i tot poden prémer plaques o colpejar guàrdies del pis inferior.
  * Pocions de vida, elixirs de vida màxima i poció de ploma.
  * Rellotge de sorra de **60 minuts** i efectes de so sintetitzats en temps real.
* **Controls tàctils** automàtics en mòbils i tauletes.

## Controls

| Tecla | Acció |
| :--- | :--- |
| `←` `→` o `A` `D` | Córrer / Moure's |
| `↑` / `W` / `Espai` | Saltar, agafar-se i enfilar-se, entrar per la porta o bloquejar en duel |
| `↓` / `S` | Ajupir-se, baixar penjat d'una cornisa, recollir espasa o beure pocions |
| `Shift` | Pas prudent (creuar punxes!) · En duel: atacar |
| `F` / `J` / `Ctrl` | Treure espasa i atacar |
| `R` | Reiniciar el nivell actual |
| `M` | Silenciar / activar el so |
| `H` | Obrir la guia de controls |

## Com jugar-hi en local

Com que utilitza mòduls ES (`type="module"`), només cal servir la carpeta amb qualsevol servidor estàtic:

```bash
python3 -m http.server 8080
```

I obrir `http://localhost:8080` al navegador.

## Com publicar-lo a GitHub Pages (en 2 minuts)

1. Crea un repositori nou a GitHub (per exemple `prince-of-persia`).
2. Enllaça aquest repositori local i puja el codi:

```bash
git remote add origin https://github.com/<EL_TEU_USUARI>/prince-of-persia.git
git push -u origin main
```

3. Al repositori de GitHub, ves a **Settings → Pages**:
   * A **Source**, tria **GitHub Actions** (ja tens el workflow configurat a `.github/workflows/pages.yml`), **o bé** tria **Deploy from a branch** → branca `main` → carpeta `/ (root)`.
4. Al cap d'un minut el tindràs jugable a:
   `https://<EL_TEU_USUARI>.github.io/prince-of-persia/`
