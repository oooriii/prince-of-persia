# Príncep de Pèrsia — Remake Clàssic (HTML5)

Un homenatge i remake jugable al navegador del mític **Prince of Persia (1989)**, fet amb **HTML5 Canvas, JavaScript pur (ES Modules) i Web Audio API**, sense dependències externes i publicat directament a **GitHub Pages**.

## Característiques

* **Escena d'introducció i interludis animats entre fases** (estil 1989): el Gran Visir activant el Rellotge de Sorra, la Princesa mirant la sorra caure, l'ombra del Guàrdia Gras i l'escena final de rescat.
* **6 nivells dissenyats a mà amb dificultat progressiva:**
  1. *Les Masmorres del Palau* — Troba l'espasa, aprèn punxes, lloses i el primer duel.
  2. *Les Galeries de les Fulles* — Guillotines, abismes de salt en cursa, reixes temporitzades i Capità.
  3. *Les Catacumbes de l'Esquelet* — Guàrdies esquelets àgils, catacumbes fosques i cripta secreta.
  4. *El Pont dels Miralls* — Guillotines dobles, el **Mirall Màgic** d'on escapa el teu **Doble (Ombra)** i Guàrdia Reial Veterà.
  5. *La Fortalesa del Guàrdia Gras* — El teu Doble et fa una entremaliadura i el mític **Guàrdia Gras** (7 vides, defensa fèrria i cops pesats!) et barra el pas.
  6. *La Torre del Visir* — Enfrontament i **fusió amb el teu Doble** (enfundant l'espasa amb `Q`!), escalada vertical i duel final contra **El Gran Visir**.
* **Combat tàctic d'espasa a 3 alçades (ALT / MIG / BAIX):**
  * Tria l'alçada amb `↑` (Alt ▲), neutral (Mig ▬) o `↓` (Baix ▼).
  * Els guàrdies bloquegen atacs a la seva zona activa i contraataquen si piques sense pensar!
  * Fes **Parades Perfectes (`Espai` / `K`)** a l'alçada de l'atac enemic (imprescindible contra els cops pesats vermells del Guàrdia Gras i el Visir!) per desequilibrar-los i clavar un contraatac.
* **Mecàniques clàssiques:** cornises (`↑` pujar, `↓` baixar penjat), pas prudent sobre punxes (`Shift`), lloses que cauen, pocions, elixirs i rellotge de 60 minuts.

## Controls

| Tecla | Acció |
| :--- | :--- |
| `←` `→` o `A` `D` | Córrer / Passos d'esgrima |
| `↑` / `W` | Saltar, enfilar-se, entrar per la porta · En duel: apuntar **ALT (▲)** |
| `↓` / `S` | Ajupir-se, baixar penjat, recollir / beure · En duel: apuntar **BAIX (▼)** |
| `F` / `J` / `Ctrl` / `Shift` | En duel: **Atacar** a l'alçada activa · Fora de duel: `Shift` = pas prudent |
| `Espai` / `K` | En duel: **Parada perfecta (Parry)** · Fora de duel: saltar / saltar escena |
| `Q` / `X` | Enfundar l'espasa en duel per fugir |
| `R` / `M` / `H` | Reiniciar nivell / Silenciar so / Obrir guia |

## Com jugar-hi en local

```bash
python3 -m http.server 8080
```

Obre `http://localhost:8080` al navegador, o juga directament a GitHub Pages:

* **Versió escriptori (i mòbil automàtic):** https://oooriii.github.io/prince-of-persia/
* **Versió consola portàtil dedicada (mòbil / iPad):** https://oooriii.github.io/prince-of-persia/mobile.html
