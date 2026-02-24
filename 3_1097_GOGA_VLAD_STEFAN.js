// Variabile globale pentru stocarea datelor
let DATA = null;
let EU_MEANS = {};
const COUNTRIES = [
    'BE', 'BG', 'CZ', 'DK', 'DE', 'EE', 'IE', 'EL', 'ES', 'FR', 'HR', 'IT', 'CY',
    'LV', 'LT', 'LU', 'HU', 'MT', 'NL', 'AT', 'PL', 'PT', 'RO', 'SI', 'SK', 'FI', 'SE'
];
const INDICATOR_LABELS = {
    'GDP_CAP': 'PIB pe cap de locuitor (EUR)',
    'LIFE_EXPECTANCY': 'Speranta de Viata (Ani)',
    'POPULATION': 'Populatie (mii)'
};
const COUNTRY_NAMES = {
    'BE': 'Belgia', 'BG': 'Bulgaria', 'CZ': 'Cehia', 'DK': 'Danemarca', 'DE': 'Germania',
    'EE': 'Estonia', 'IE': 'Irlanda', 'EL': 'Grecia', 'ES': 'Spania', 'FR': 'Franta',
    'HR': 'Croatia', 'IT': 'Italia', 'CY': 'Cipru', 'LV': 'Letonia', 'LT': 'Lituania',
    'LU': 'Luxemburg', 'HU': 'Ungaria', 'MT': 'Malta', 'NL': 'Olanda', 'AT': 'Austria',
    'PL': 'Polonia', 'PT': 'Portugalia', 'RO': 'Romania', 'SI': 'Slovenia',
    'SK': 'Slovacia', 'FI': 'Finlanda', 'SE': 'Suedia'
};
const YEARS = Array.from({ length: 19 }, (_, i) => 2000 + i); // 2000-2018 (din eurostat.json)

// Mapare de la cheile din JSON (tara, an, SV/PIB/POP) la cheile din Cod (LIFE_EXPECTANCY, GDP_CAP, POPULATION)
const INDICATOR_MAP = {
    'SV': 'LIFE_EXPECTANCY',
    'PIB': 'GDP_CAP',
    'POP': 'POPULATION'
};

// Adresa fisierului JSON
const PUBLIC_DATA_URL = 'http://ase.softmentor.ro/eurostat.json';

// Dimensiuni pentru SVG
const SVG_MARGIN = { top: 30, right: 30, bottom: 50, left: 60 };
const SVG_WIDTH = 800;
const SVG_HEIGHT = 400;

// Dimensiuni pentru Canvas
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;

// Referinte DOM - DECLARATE GLOBAL, INITIALIZATE IN initApp()
let countrySelect = null;
let indicatorSelect = null;
let yearSelect = null;
let animateBtn = null;
let svgContainer = null;
let canvas = null;
let ctx = null;
let tooltip = null;
let tableContainer = null;

// *****************************************************************
// 2p - Preluare automata de date (pentru API)
// 

/**
 *  transforma lista plata de obiecte (din eurostat.json)
 * intr-o structura ierarhica
 */
function processFlatData(flatData) {
    const processedData = {};

    for (const item of flatData) {
        const countryCode = item.tara;
        
        const year = parseInt(item.an); 
        const indicatorKey = INDICATOR_MAP[item.indicator];
        const value = item.valoare;

        if (!countryCode || isNaN(year) || !indicatorKey || value === null) {
            // Ignoram inregistrarile incomplete 
            continue;
        }

        if (!processedData[countryCode]) {
            processedData[countryCode] = {};
        }

      
        if (!processedData[countryCode][year.toString()]) {
            processedData[countryCode][year.toString()] = {};
        }
        
       
        processedData[countryCode][year.toString()][indicatorKey] = value;
    }
    
    return processedData;
}


/**
 * preluarea si procesarea datelor de la API-ul Eurostat.
 *
 */
async function fetchAndProcessDataFromEurostat() {
    console.log("2p: Cerinta de preluare date API in curs...");

    // 1. Incercare incarcare locala 
    try {
        let response = await fetch('media/eurostat.json'); 
        if (response.ok) {
            console.log("Date locale incarcate din 'media/' cu succes.");
            const flatData = await response.json();
            return processFlatData(flatData);
        }
    } catch (e) {
        console.warn("Incarcare din 'media/eurostat.json' a esuat. Incercam fallback-uri.");
    }
    
    
}

/**
 *  media UE pentru fiecare indicator si an.
 *  pentru colorarea tabelului (2p).
 */
function calculateEUMeans(data) {
    const means = {};

    for (const year of YEARS) {
        let totalGDP = 0;
        let totalSV = 0;
        let totalPop = 0;
        let validCount = 0;

        for (const countryCode in data) {
            const countryData = data[countryCode];
            
            const yearStr = year.toString();
            
            if (countryData[yearStr] && countryData[yearStr].GDP_CAP !== undefined && countryData[yearStr].LIFE_EXPECTANCY !== undefined && countryData[yearStr].POPULATION !== undefined) {
                totalGDP += countryData[yearStr].GDP_CAP;
                totalSV += countryData[yearStr].LIFE_EXPECTANCY;
                totalPop += countryData[yearStr].POPULATION;
                validCount++;
            }
        }
        if (validCount > 0) {
            means[year] = {
                GDP_CAP: totalGDP / validCount,
                LIFE_EXPECTANCY: totalSV / validCount,
                POPULATION: totalPop / validCount,
            };
        }
    }
    return means;
}
/**
 * Initializeaza controalele (selects) si ataseaza evenimentele (1p).
 */
function initializeControls() {
    
    if (!countrySelect || !yearSelect || !indicatorSelect || !animateBtn) {
        console.error("Elementele DOM pentru controale nu au fost gasite.");
        if (tableContainer) {
            tableContainer.innerHTML = '<div class="alert alert-danger" role="alert">Eroare de initializare: Lipsesc elemente HTML (Select/Butoane).</div>';
        }
        return;
    }

    
    for (const code of COUNTRIES) {
        const option = document.createElement('option');
        option.value = code;
        option.textContent = COUNTRY_NAMES[code] || code;
        countrySelect.appendChild(option);
    }

    // Populare Select Ani
   
    YEARS.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    });
  
    yearSelect.value = YEARS[YEARS.length - 1];

    // Atasare functii de tratare pentru evenimente (1p)
    countrySelect.addEventListener('change', updateVisualizations);
    indicatorSelect.addEventListener('change', updateVisualizations);
    yearSelect.addEventListener('change', updateVisualizations);
    animateBtn.addEventListener('click', () => animateCanvasChart(DATA));
    
    // vizualizarile sunt desenate imediat dupa populare
    updateVisualizations(); 
}

/**
 * 
 */
function updateVisualizations() {
    
    if (!DATA || !countrySelect || !yearSelect || !svgContainer || !canvas || !tableContainer) {
        console.warn("Nu se poate actualiza vizualizarea. Date sau elemente DOM lipsa.");
        return;
    }

    const selectedCountry = countrySelect.value;
    const selectedIndicator = indicatorSelect.value;
    const selectedYear = parseInt(yearSelect.value);
    const yearStr = selectedYear.toString();

    if (DATA[selectedCountry] && DATA[selectedCountry][yearStr]) {
        drawSVGChart(DATA, selectedCountry, selectedIndicator); // Cerinta 1p (SVG)
    } else {
        svgContainer.innerHTML = '<p class="text-center text-danger">Date incomplete pentru graficul de evolutie.</p>';
        setupTooltipListeners(svgContainer, null); 
    }
    
    drawCanvasChart(DATA, selectedYear);                   // Cerinta 1p (Canvas)
    drawTable(DATA, selectedYear);                         // Cerinta 2p (Tabel)
}


// 
// 1p (SVG) + 1p (Tooltip) - Grafic Evolutie (Linie/Histograma)
// 

function showTooltip(e, htmlContent) {
    if (!tooltip) return;

    // 1. Seteaza continutul si afiseaza tooltip-ul pentru a-i calcula dimensiunile
    tooltip.innerHTML = htmlContent;
    tooltip.style.opacity = 1;
    tooltip.style.display = 'block';

    // 2. Calculeaza pozitia optima
    const offsetX = 15;
    const offsetY = 15;
    let left = e.clientX + offsetX;
    let top = e.clientY + offsetY;

    const tooltipWidth = tooltip.offsetWidth;
    const tooltipHeight = tooltip.offsetHeight;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // Aj pe orizontal daca iese in dreapta
    if (left + tooltipWidth > windowWidth) {
        left = e.clientX - tooltipWidth - offsetX;
    }
    // in stanga
    if (left < 0) {
        left = offsetX;
    }

    // in jos
    if (top + tooltipHeight > windowHeight) {
        top = e.clientY - tooltipHeight - offsetY;
    }
    //in sus
    if (top < 0) {
        top = offsetY;
    }

    // 3. pt poz finala
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
}

/**
 * Ascunde tooltip-ul global.
 */
function hideTooltip() {
    if (tooltip) {
        tooltip.style.opacity = 0;
        tooltip.style.display = 'none';
    }
}

function drawSVGChart(data, countryCode, indicator) {
    const countryData = data[countryCode];
    
    const values = YEARS.map(yearNum => {
        const year = yearNum.toString();
        return {
            year: yearNum,
            value: countryData[year] ? countryData[year][indicator] : null
        };
    }).filter(d => d.value !== null);

    // Desenare Grafic SVG

    // Reset SVG
    svgContainer.innerHTML = '';
    const svgWidth = svgContainer.clientWidth;
    const svgHeight = SVG_HEIGHT;
    const width = svgWidth - SVG_MARGIN.left - SVG_MARGIN.right;
    const height = svgHeight - SVG_MARGIN.top - SVG_MARGIN.bottom;

    // Creare element SVG
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", svgWidth);
    svg.setAttribute("height", svgHeight);
    svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
    svgContainer.appendChild(svg);

    // Grup pentru grafic (translatat)
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("transform", `translate(${SVG_MARGIN.left}, ${SVG_MARGIN.top})`);
    svg.appendChild(g);

    // Scale
    const maxVal = Math.max(...values.map(d => d.value));
    const xScale = (year) => width / (YEARS.length - 1) * (year - YEARS[0]);
    const yScale = (value) => height - (value / maxVal) * height;

    // Desenare Axa X (Ani)
    const xAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
    xAxis.setAttribute("x1", 0);
    xAxis.setAttribute("y1", height);
    xAxis.setAttribute("x2", width);
    xAxis.setAttribute("y2", height);
    xAxis.setAttribute("stroke", "#444");
    g.appendChild(xAxis);

    // Marcaje pe Axa X
    YEARS.forEach((year, i) => {
        const x = xScale(year);
        if (i % 3 === 0) { // Afisam doar o parte din ani
            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", x);
            text.setAttribute("y", height + 30);
            text.setAttribute("text-anchor", "middle");
            text.setAttribute("font-size", "12");
            text.textContent = year;
            g.appendChild(text);
        }
    });

    // Desenare Axa Y
    const yAxis = document.createElementNS("http://www.w3.org/2000/svg", "line");
    yAxis.setAttribute("x1", 0);
    yAxis.setAttribute("y1", 0);
    yAxis.setAttribute("x2", 0);
    yAxis.setAttribute("y2", height);
    yAxis.setAttribute("stroke", "#444");
    g.appendChild(yAxis);

    // Marcaje pe Axa Y
    for (let i = 0; i <= 5; i++) {
        const val = Math.round(maxVal / 5 * i);
        const y = yScale(val);
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", -10);
        text.setAttribute("y", y + 5);
        text.setAttribute("text-anchor", "end");
        text.setAttribute("font-size", "12");
        text.textContent = val.toLocaleString('ro-RO');
        g.appendChild(text);

        // Linii de grila
        const gridLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        gridLine.setAttribute("x1", 0);
        gridLine.setAttribute("y1", y);
        gridLine.setAttribute("x2", width);
        gridLine.setAttribute("y2", y);
        gridLine.setAttribute("stroke", "#eee");
        gridLine.setAttribute("stroke-dasharray", "3 3");
        g.insertBefore(gridLine, xAxis);
    }

    // Desenare Linie (Line)
    const pathData = values.map(d => `${xScale(d.year)},${yScale(d.value)}`).join('L');
    if (pathData) {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M${pathData}`);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "#0d6efd");
        path.setAttribute("stroke-width", "3");
        g.appendChild(path);
    }

    // Desenare Puncte (Circles)
    values.forEach(d => {
        const x = xScale(d.year);
        const y = yScale(d.value);
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", 4);
        circle.setAttribute("fill", "#0d6efd");
        circle.setAttribute("stroke", "#fff");
        circle.setAttribute("stroke-width", "2");
        circle.dataset.year = d.year; // Pentru tooltip
        circle.dataset.value = d.value;
        g.appendChild(circle);
    });

    // Titlu Grafic
    const title = document.createElementNS("http://www.w3.org/2000/svg", "text");
    title.setAttribute("x", width / 2);
    title.setAttribute("y", -10);
    title.setAttribute("text-anchor", "middle");
    title.setAttribute("font-size", "16");
    title.setAttribute("font-weight", "bold");
    title.textContent = `Evolutia ${INDICATOR_LABELS[indicator]} in ${COUNTRY_NAMES[countryCode]}`;
    g.appendChild(title);

    // Adaugare listeneri pentru Tooltip
    setupTooltipListeners(svg, countryData);
}

/**
 * Seteaza listenerii de mousemove/mouseout pentru Tooltip (Cerinta 1p).
 */
function setupTooltipListeners(svg, countryData) {
    // Zona transparenta care acopera graficul pentru a detecta mouse-ul
    const hoverRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const width = svgContainer.clientWidth - SVG_MARGIN.left - SVG_MARGIN.right;
    const height = SVG_HEIGHT - SVG_MARGIN.top - SVG_MARGIN.bottom;
    
    hoverRect.setAttribute("width", width);
    hoverRect.setAttribute("height", height);
    hoverRect.setAttribute("opacity", 0);
    
   
    const g = svg.querySelector('g');
    if (g) {
       
        g.insertBefore(hoverRect, g.firstChild);
    }

    hoverRect.addEventListener('mousemove', function(e) {
        if (!countryData) {
            hideTooltip();
            return;
        }
        
        // Calculeaza coordonata X a mouse-ului relativ la grafic
        const svgRect = svg.getBoundingClientRect();
        const mouseX = e.clientX - svgRect.left - SVG_MARGIN.left;

        // Determina cel mai apropiat an
        const yearIndex = Math.round(mouseX / (width / (YEARS.length - 1)));
        const closestYear = YEARS[Math.min(yearIndex, YEARS.length - 1)].toString(); // Anul ca string

        const dataPoint = countryData[closestYear];

        if (dataPoint && dataPoint.GDP_CAP !== undefined && dataPoint.LIFE_EXPECTANCY !== undefined && dataPoint.POPULATION !== undefined) {
            const content = `
                <strong>An: ${closestYear}</strong><br>
                ${INDICATOR_LABELS.GDP_CAP}: ${Math.round(dataPoint.GDP_CAP).toLocaleString('ro-RO')} EUR<br>
                ${INDICATOR_LABELS.LIFE_EXPECTANCY}: ${dataPoint.LIFE_EXPECTANCY} Ani<br>
                ${INDICATOR_LABELS.POPULATION}: ${Math.round(dataPoint.POPULATION).toLocaleString('ro-RO')} mii
            `;
            showTooltip(e, content);
        } else {
            hideTooltip();
        }
    });

    hoverRect.addEventListener('mouseout', hideTooltip);
}

// *****************************************************************
// 1p (Canvas) + 1p (Animatie) - Bubble Chart (Canvas)
// 

function drawCanvasChart(data, year) {
   
    if (!ctx) return; 
    
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); // Curata canvas
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); // Fundal alb

    // Dimensiuni pentru grafic intern
    const padding = 50;
    const chartWidth = CANVAS_WIDTH - 2 * padding;
    const chartHeight = CANVAS_HEIGHT - 2 * padding;
    
    const yearStr = year.toString(); 

    //  anul curent
    const yearData = COUNTRIES
        .map(code => ({
            code: code,
            country: COUNTRY_NAMES[code],
            gdp: data[code][yearStr] ? data[code][yearStr].GDP_CAP : null,
            sv: data[code][yearStr] ? data[code][yearStr].LIFE_EXPECTANCY : null,
            pop: data[code][yearStr] ? data[code][yearStr].POPULATION : null,
        }))
        .filter(d => d.gdp !== null && d.sv !== null && d.pop !== null);

    if (yearData.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '20px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(`Nu există date complete pentru anul ${year}.`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        return;
    }

    // Scale (GDP - X, Life Expectancy - Y, Population - Radius)
    const maxGDP = Math.max(...yearData.map(d => d.gdp));
    const minGDP = Math.min(...yearData.map(d => d.gdp));
    const maxSV = Math.max(...yearData.map(d => d.sv));
    const minSV = Math.min(...yearData.map(d => d.sv));
    const maxPop = Math.max(...yearData.map(d => d.pop));
    const minPop = Math.min(...yearData.map(d => d.pop));

    const radiusScale = (pop) => 5 + (pop - minPop) / (maxPop - minPop) * 20; 

    const xScale = (gdp) => padding + (gdp - minGDP) / (maxGDP - minGDP) * chartWidth;
    const yScale = (sv) => CANVAS_HEIGHT - padding - (sv - minSV) / (maxSV - minSV) * chartHeight;

    // Desenare Bule
    yearData.forEach((d, i) => {
        const x = xScale(d.gdp);
        const y = yScale(d.sv);
        const r = radiusScale(d.pop);
        const colorHue = (i * 137) % 360; // Culori ciclice 

        // Desenare Bula (cerc)
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = `hsla(${colorHue}, 70%, 50%, 0.6)`;
        ctx.fill();
        ctx.strokeStyle = `hsla(${colorHue}, 70%, 30%, 0.8)`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Desenare Text (cod țară)
        ctx.fillStyle = '#333';
        ctx.font = '10px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.code, x, y);
    });

    //  Axe și Titlu
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1;
    ctx.font = '12px Inter';
    ctx.fillStyle = '#333';

    // Axa X (orizontală)
    ctx.beginPath();
    ctx.moveTo(padding, CANVAS_HEIGHT - padding);
    ctx.lineTo(CANVAS_WIDTH - padding, CANVAS_HEIGHT - padding);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillText('PIB pe cap de locuitor (EUR)', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 10);
    ctx.fillText(Math.round(minGDP).toLocaleString('ro-RO'), padding, CANVAS_HEIGHT - 30);
    ctx.fillText(Math.round(maxGDP).toLocaleString('ro-RO'), CANVAS_WIDTH - padding, CANVAS_HEIGHT - 30);

    // Axa Y (verticală)
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, CANVAS_HEIGHT - padding);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SV', padding - 30, padding);
    ctx.fillText(minSV.toFixed(1), padding - 30, CANVAS_HEIGHT - padding + 5);
    ctx.fillText(maxSV.toFixed(1), padding - 30, padding);

    // Titlu An
    ctx.font = '24px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(`Bubble Chart - Anul ${year}`, CANVAS_WIDTH / 2, 30);
}

/**
 * Rulează animația Bubble Chart (Cerinta 1p - Animație).
 */
function animateCanvasChart(data) {
    if (!animateBtn || !DATA) return;

    animateBtn.disabled = true;
    let yearIndex = 0;
    const animationInterval = 500; // 500ms per year

    function nextFrame() {
        if (yearIndex < YEARS.length) {
            const currentYear = YEARS[yearIndex];
            if (yearSelect) yearSelect.value = currentYear; // Verificare adăugată
            drawCanvasChart(data, currentYear);
            yearIndex++;
            setTimeout(nextFrame, animationInterval);
        } else {
            animateBtn.disabled = false;
            if (yearSelect) yearSelect.value = YEARS[YEARS.length - 1]; // Revert la ultimul an
            updateVisualizations(); // Re-deseneaza graficele
        }
    }

    nextFrame();
}

// 
// 2p - Afisare Date Sub Formă de Tabel (Colorare fata de media UE)
// 

/**
 * Determină culoarea de fundal pentru o celulă bazată pe valoare și media UE (2p).
*/
function getColorForCell(value, mean, indicator) {
    // 1. Tratare date lipsa
    if (value === null || value === undefined || mean === null || mean === undefined) {
        return 'transparent'; // Celula ramane transparenta daca nu avem date
    }

    // 2. Colectare date valide pentru min/max
    const indicatorData = [];
    for (const year of YEARS) {
        for (const countryCode in DATA) {
            const yearStr = year.toString();
            const countryData = DATA[countryCode][yearStr];
            // Verificare  pentru existenta datelor
            if (countryData && countryData[indicator] !== undefined && countryData[indicator] !== null) {
                indicatorData.push(countryData[indicator]);
            }
        }
    }

    if (indicatorData.length < 2) return 'transparent'; // Nu putem calcula daca nu avem un interval

    const min = Math.min(...indicatorData);
    const max = Math.max(...indicatorData);

    
    let normalized;
    if (value < mean) {
        // Valoare sub medie (interval [min, mean]) -> De la rosu (0) la galben (60)
        normalized = (value - min) / (mean - min);
        const hue = normalized * 60; 
        return `hsl(${hue}, 90%, 60%)`;
    } else {
        // Valoare peste medie (interval [mean, max]) -> De la galben (60) la verde (120)
        normalized = (value - mean) / (max - mean);
        const hue = 60 + (normalized * 60); 
        return `hsl(${hue}, 90%, 60%)`;
    }
}

/**
 * Genereaza tabelul de date pentru un an selectat (2p).
 */
function drawTable(data, year) {
    if (!tableContainer) return;

    tableContainer.innerHTML = '';
    const yearStr = year.toString(); 
    const meanData = EU_MEANS[year];

    if (!meanData) {
        tableContainer.innerHTML = `<p class="alert alert-warning">Nu există date de medie UE pentru anul ${year}.</p>`;
        return;
    }

    let html = `<table class="table table-bordered table-striped data-table">
                    <thead class="table-primary">
                        <tr>
                            <th>Țară</th>
                            <th>${INDICATOR_LABELS.GDP_CAP} (Media UE: ${Math.round(meanData.GDP_CAP).toLocaleString('ro-RO')})</th>
                            <th>${INDICATOR_LABELS.LIFE_EXPECTANCY} (Media UE: ${meanData.LIFE_EXPECTANCY.toFixed(2)})</th>
                            <th>${INDICATOR_LABELS.POPULATION} (Media UE: ${Math.round(meanData.POPULATION).toLocaleString('ro-RO')})</th>
                        </tr>
                    </thead>
                    <tbody>`;

    COUNTRIES.forEach(code => {
        const countryData = data[code][yearStr]; 
        const gdp = countryData ? countryData.GDP_CAP : null;
        const sv = countryData ? countryData.LIFE_EXPECTANCY : null;
        const pop = countryData ? countryData.POPULATION : null;

        const gdpColor = getColorForCell(gdp, meanData.GDP_CAP, 'GDP_CAP');
        const svColor = getColorForCell(sv, meanData.LIFE_EXPECTANCY, 'LIFE_EXPECTANCY');
        const popColor = getColorForCell(pop, meanData.POPULATION, 'POPULATION');

        html += `<tr>
                    <td class="fw-bold text-start">${COUNTRY_NAMES[code] || code}</td>
                    <td style="background-color: ${gdpColor};">
                        ${gdp !== null ? Math.round(gdp).toLocaleString('ro-RO') : 'N/A'}
                    </td>
                    <td style="background-color: ${svColor};">
                        ${sv !== null ? sv.toFixed(1) : 'N/A'}
                    </td>
                    <td style="background-color: ${popColor};">
                        ${pop !== null ? Math.round(pop).toLocaleString('ro-RO') : 'N/A'}
                    </td>
                 </tr>`;
    });

    html += `</tbody></table>`;
    tableContainer.innerHTML = html;

    // Adaugare evenimente centralizate tooltip
    const tabel = tableContainer.querySelector('table');
    if (tabel) {
        tabel.addEventListener('mouseover', (e) => {
            if (e.target.tagName === 'TD') {
                const content = e.target.textContent.trim();
                //Afiseaza tooltip doar daca celula are conținut relevant
                if (content && content !== 'N/A') {
                    showTooltip(e, content);
                }
            }
        });

        tabel.addEventListener('mouseout', (e) => {
            if (e.target.tagName === 'TD') {
                hideTooltip();
            }
        });
    }

    const inputCautare = document.querySelector('input[type="search"]');
    if (inputCautare) {
        inputCautare.addEventListener('input', function() {
            const filter = this.value.toLowerCase();
            const rows = tableContainer.querySelectorAll('tbody tr');

            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                let rowText = '';
                cells.forEach(cell => {
                    rowText += cell.textContent + ' ';
                });

                if (rowText.toLowerCase().includes(filter)) {
                    row.style.display = '';
                } else {
                    row.style.display = 'none';
                }
            });
        });
    }
}

/**
 * Functia de pornire
 */
async function initApp() {
    // 1. Preluarea referintelor DOM 
    countrySelect = document.getElementById('countrySelect');
    indicatorSelect = document.getElementById('indicatorSelect');
    yearSelect = document.getElementById('yearSelect');
    animateBtn = document.getElementById('animateBtn');
    svgContainer = document.getElementById('line-chart');
    canvas = document.getElementById('bubble-chart');
    tooltip = document.getElementById('tooltip');
    tableContainer = document.getElementById('table-container');

    // Stiluri inițiale pentru tooltip
    if (tooltip) {
        tooltip.style.position = 'fixed';
        tooltip.style.opacity = 0;
        tooltip.style.display = 'none';
        tooltip.style.pointerEvents = 'none'; //nu lasa tooltip-ul sa fure evenimentele de mouse
        tooltip.style.transition = 'opacity 0.2s';
        
        tooltip.style.backgroundColor = 'rgba(249, 249, 249, 0.95)';
        tooltip.style.border = '1px solid #ccc';
        tooltip.style.padding = '10px';
        tooltip.style.borderRadius = '5px';
        tooltip.style.zIndex = '1000';
        tooltip.style.color = '#333'; 
    }

    // 2. Initializarea Canvas si context
    if (canvas) {
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        ctx = canvas.getContext('2d');
    }
    // 3. Incarca si proceseaza datele 
    DATA = await fetchAndProcessDataFromEurostat();

    if (DATA) {
        EU_MEANS = calculateEUMeans(DATA); // Calculeaza mediile pentru colorarea tabelului
        initializeControls(); // Seteaza select-urile si listenerii (populeaza listele)
    }
}

// Punctul de intrare al aplicatiei
window.onload = initApp;
