# Vizualizare Indicatori UE (PIB / Speranță de viață / Populație) 🇪🇺📊

Acest proiect este o aplicație web interactivă dezvoltată pentru a vizualiza date statistice (preluate de la Eurostat) referitoare la țările din Uniunea Europeană. Utilizatorii pot explora indicatori precum Produsul Intern Brut (PIB), Speranța de viață și Populația, prin intermediul unei interfețe grafice animate.

## 🚀 Funcționalități
* **Filtrare dinamică:** Selectarea țării, a indicatorului dorit și a anului de referință prin meniuri drop-down.
* **Reprezentare vizuală:** Generarea unei animații de tip Bubble Chart pentru o interpretare intuitivă și modernă a datelor.
* **Procesare date JSON:** Preluarea asincronă a datelor dintr-un set de date local (`eurostat.json`).

## 🛠️ Tehnologii Utilizate
* **HTML5 & CSS3:** Pentru structurarea și stilizarea interfeței de utilizator.
* **JavaScript (ES6+):** Logica aplicației, manipularea DOM-ului, Fetch API pentru citirea datelor și gestionarea animației grafice.

## ⚙️ Cum să rulezi proiectul local
Deoarece proiectul preia date dintr-un fișier local JSON (`media/eurostat.json`) folosind o cerere de tip `fetch()`, deschiderea directă a fișierului `.html` în browser prin dublu-clic va genera o eroare de securitate **CORS**. 

Pentru a rula aplicația corect, este necesar un server web local:

1. Descarcă sau clonează acest repository:
   ```bash
   git clone [https://github.com/Valahut/Multimedia-Indicatori-UE-PIB-SV-Populatie-.git](https://github.com/Valahut/Multimedia-Indicatori-UE-PIB-SV-Populatie-.git)
