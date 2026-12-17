
// =====================================================
// FILTERS
// =====================================================


// =====================================================
// MESOS
// =====================================================

const monthNames = {
    gener: 0, enero: 0, jan: 0, ene: 0, gen: 0,
    febrer: 1, febrero: 1, feb: 1,
    marc: 2, marzo: 2, mar: 2,
    abril: 3, abr: 3,
    maig: 4, mayo: 4, may: 4,
    juny: 5, junio: 5, jun: 5,
    juliol: 6, julio: 6, jul: 6,
    agost: 7, agosto: 7, ago: 7, aug: 7,
    setembre: 8, septiembre: 8, sep: 8, sept: 8,
    octubre: 9, oct: 9,
    novembre: 10, noviembre: 10, nov: 10,
    desembre: 11, diciembre: 11, dec: 11, des: 11
};

const monthPattern = Object.keys(monthNames)
    .sort((a, b) => b.length - a.length)
    .join("|");


// =====================================================
// INTERPRETAR LA CERCA
// =====================================================

function parseDateSearch(value) {

    let query = String(value || "").trim();

    let year = null;
    let month = null;
    let day = null;

    // DD/MM/YYYY
    const fullDate = query.match(
        /\b(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})\b/
    );

    if (fullDate) {

        const d = Number(fullDate[1]);
        const m = Number(fullDate[2]);
        const y = Number(fullDate[3]);

        if (
            d >= 1 && d <= 31 &&
            m >= 1 && m <= 12
        ) {
            day = d;
            month = m - 1;
            year = y;

            query = query.replace(fullDate[0], " ");
        }
    }

    // MM/YYYY
    if (year === null) {

        const monthYear = query.match(
            /\b(\d{1,2})\/((?:19|20)\d{2})\b/
        );

        if (monthYear) {

            const m = Number(monthYear[1]);

            if (m >= 1 && m <= 12) {

                month = m - 1;
                year = Number(monthYear[2]);

                query = query.replace(monthYear[0], " ");
            }
        }
    }

    // NORMALITZAR EL TEXT RESTANT
    query = normalizeText(query);

    // ANY
    if (year === null) {

        const yearMatch = query.match(/\b(?:19|20)\d{2}\b/);

        if (yearMatch) {

            year = Number(yearMatch[0]);

            query = query.replace(yearMatch[0], " ");
        }
    }

    // MES ESCRIT
    const tokens = query.split(/\s+/).filter(Boolean);
    const remainingTokens = [];

    tokens.forEach(token => {

        if (monthNames[token] !== undefined) {
            month = monthNames[token];
        } else {
            remainingTokens.push(token);
        }

    });

    return {
        year,
        month,
        day,
        text: remainingTokens.join(" ")
    };
}


// =====================================================
// EXTRAURE INFORMACIÓ DE LES DATES
// =====================================================

function getActivityDateInfo(value) {

    const text = normalizeText(String(value || ""));

    const info = {
        years: new Set(),
        months: new Set(),
        dayRanges: []
    };

    // Converteix any i mes en un número seqüencial.
    // Exemple: gener 2026 = 2026 * 12
    function serialMonth(year, month) {
        return year * 12 + month;
    }

    function addMonth(year, month) {

        if (
            Number.isInteger(year) &&
            month >= 0 &&
            month <= 11
        ) {
            info.months.add(serialMonth(year, month));
            info.years.add(year);
        }
    }

    function addMonthRange(start, end) {

        if (end < start) return;

        for (let m = start; m <= end; m++) {

            info.months.add(m);

            info.years.add(Math.floor(m / 12));
        }
    }

    function addDayRange(year, month, startDay, endDay) {

        if (
            month < 0 || month > 11 ||
            startDay < 1 || endDay > 31 ||
            startDay > endDay
        ) return;

        addMonth(year, month);

        info.dayRanges.push({
            year,
            month,
            startDay,
            endDay
        });
    }


    // -------------------------------------------------
    // ANYS EXPLICITS
    // També detecta cursos acadèmics 2025-2026.
    // -------------------------------------------------

    const yearMatches = text.match(
        /\b(?:19|20)\d{2}\b/g
    ) || [];

    yearMatches.forEach(y => {
        info.years.add(Number(y));
    });


    // -------------------------------------------------
    // INTERVALS DE MESOS
    // Exemple: març-maig 2026
    // -------------------------------------------------

    const monthRangeRegex = new RegExp(
        "\\b(" + monthPattern + ")\\s*[–-]\\s*(" +
        monthPattern + ")\\s+((?:19|20)\\d{2})\\b",
        "g"
    );

    let match;

    while ((match = monthRangeRegex.exec(text)) !== null) {

        const startMonth = monthNames[match[1]];
        const endMonth = monthNames[match[2]];
        const year = Number(match[3]);

        addMonthRange(
            serialMonth(year, startMonth),
            serialMonth(year, endMonth)
        );
    }


    // -------------------------------------------------
    // INTERVALS ENTRE MESOS I ANYS
    // Exemple: octubre 2025 - juny 2026
    // -------------------------------------------------

    const monthYearRangeRegex = new RegExp(
        "\\b(" + monthPattern + ")\\s+((?:19|20)\\d{2})" +
        "\\s*[–-]\\s*(" + monthPattern +
        ")\\s+((?:19|20)\\d{2})\\b",
        "g"
    );

    while ((match = monthYearRangeRegex.exec(text)) !== null) {

        const start = serialMonth(
            Number(match[2]),
            monthNames[match[1]]
        );

        const end = serialMonth(
            Number(match[4]),
            monthNames[match[3]]
        );

        addMonthRange(start, end);
    }


    // -------------------------------------------------
    // DATES ISO
    // Exemple: 2025-09-24
    // -------------------------------------------------

    const isoRegex =
        /\b((?:19|20)\d{2})-(\d{1,2})-(\d{1,2})\b/g;

    while ((match = isoRegex.exec(text)) !== null) {

        addDayRange(
            Number(match[1]),
            Number(match[2]) - 1,
            Number(match[3]),
            Number(match[3])
        );
    }


    // -------------------------------------------------
    // INTERVALS NUMÈRICS
    // Exemple: 08-15/09/2025
    // -------------------------------------------------

    const numericRangeRegex =
        /\b(\d{1,2})\s*[–-]\s*(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})\b/g;

    while ((match = numericRangeRegex.exec(text)) !== null) {

        addDayRange(
            Number(match[4]),
            Number(match[3]) - 1,
            Number(match[1]),
            Number(match[2])
        );
    }


    // -------------------------------------------------
    // LLISTES DE DIES
    // Exemple: 02, 09, 16, 24 i 25/03/2026
    // -------------------------------------------------

    const dayListRegex =
        /((?:\d{1,2}\s*(?:,|i|and)\s*)*\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})/g;

    while ((match = dayListRegex.exec(text)) !== null) {

        const days = match[1].match(/\d{1,2}/g) || [];

        const month = Number(match[2]) - 1;
        const year = Number(match[3]);

        days.forEach(d => {

            const day = Number(d);

            addDayRange(year, month, day, day);
        });
    }


    // -------------------------------------------------
    // DATES NUMÈRIQUES INDIVIDUALS
    // Exemple: 15/11/2025
    // -------------------------------------------------

    const numericDateRegex =
        /\b(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})\b/g;

    while ((match = numericDateRegex.exec(text)) !== null) {

        addDayRange(
            Number(match[3]),
            Number(match[2]) - 1,
            Number(match[1]),
            Number(match[1])
        );
    }


    // -------------------------------------------------
    // DATES ESCRITES
    // Exemple: 7 novembre 2024
    // -------------------------------------------------

    const textualDateRegex = new RegExp(
        "\\b(\\d{1,2})\\s+(?:de\\s+)?(" +
        monthPattern +
        ")\\s+(?:de\\s+)?((?:19|20)\\d{2})\\b",
        "g"
    );

    while ((match = textualDateRegex.exec(text)) !== null) {

        const day = Number(match[1]);
        const month = monthNames[match[2]];
        const year = Number(match[3]);

        addDayRange(year, month, day, day);
    }


    // -------------------------------------------------
    // MES + ANY
    // Exemple: juny 2026
    // -------------------------------------------------

    const monthYearRegex = new RegExp(
        "\\b(" + monthPattern + ")\\s+((?:19|20)\\d{2})\\b",
        "g"
    );

    while ((match = monthYearRegex.exec(text)) !== null) {

        addMonth(
            Number(match[2]),
            monthNames[match[1]]
        );
    }


    return info;
}


// =====================================================
// COMPROVAR SI UNA ACTIVITAT COINCIDEIX AMB LA DATA
// =====================================================

function matchesDateSearch(activity, search) {

    const info = getActivityDateInfo(activity.date);

    // ANY
    if (
        search.year !== null &&
        !info.years.has(search.year)
    ) {
        return false;
    }

    // MES
    if (search.month !== null) {

        const matchesMonth = [...info.months].some(serial => {

            const month = serial % 12;
            const year = Math.floor(serial / 12);

            return (
                month === search.month &&
                (search.year === null || year === search.year)
            );
        });

        if (!matchesMonth) return false;
    }

    // DIA
    if (search.day !== null) {

        const exactMatch = info.dayRanges.some(range => {

            return (
                (search.year === null || range.year === search.year) &&
                (search.month === null || range.month === search.month) &&
                search.day >= range.startDay &&
                search.day <= range.endDay
            );
        });

        if (!exactMatch) return false;
    }

    return true;
}


// =====================================================
// APLICA TOTS ELS FILTRES
// =====================================================

function applyFilters() {

    const dateSearch = parseDateSearch(filters.search);

    state.filteredActivities = state.activities.filter(activity => {

        // CENTRE
        if (
            filters.center !== "all" &&
            activity.center !== filters.center
        ) {
            return false;
        }

        // DATA ESCRITA AL CERCADOR
        if (
            dateSearch.year !== null ||
            dateSearch.month !== null ||
            dateSearch.day !== null
        ) {

            if (!matchesDateSearch(activity, dateSearch)) {
                return false;
            }
        }

        // INFORMACIÓ DE DATES
        const activityInfo = getActivityDateInfo(activity.date);

        // FILTRE INDEPENDENT D'ANY
        if (
            filters.year != null &&
            filters.year !== "" &&
            !activityInfo.years.has(Number(filters.year))
        ) {
            return false;
        }

        // FILTRE INDEPENDENT DE MES
        if (
            filters.month != null &&
            filters.month !== "" &&
            ![...activityInfo.months].some(serial =>
                serial % 12 === Number(filters.month)
            )
        ) {
            return false;
        }

        // CERCA TEXTUAL
        if (dateSearch.text) {

            const haystack = normalizeText([
                activity.title,
                activity.place,
                activity.poblacio,
                activity.center
            ].join(" "));

            if (!haystack.includes(dateSearch.text)) {
                return false;
            }
        }

        return true;
    });
}


// =====================================================
// REFRESH GENERAL
// =====================================================

function refreshUI() {

    applyFilters();

    // MAPA
    drawMarkers();

    // LLISTA
    renderActivityList();

    // GRÀFIC
    if (ui.chartContainer.style.display !== "none") {
        renderChart();
    }
}


// =====================================================
// RESETEJAR FILTRES
// =====================================================

function resetFilters() {

    filters.center = "all";
    filters.search = "";
    filters.year = null;
    filters.month = null;
}


// =====================================================
// NOMBRE D'ACTIVITATS VISIBLES
// =====================================================

function getVisibleCount() {

    return state.filteredActivities.length;
}


// =====================================================
// HI HA FILTRES ACTIUS?
// =====================================================

function hasActiveFilters() {

    return (
        filters.center !== "all" ||
        filters.search !== "" ||
        filters.year != null ||
        filters.month != null
    );
}
