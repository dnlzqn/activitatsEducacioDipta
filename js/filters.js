// =====================================================
// FILTRES
// =====================================================


// =====================================================
// CERCA PER DATA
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


// Detecta si la cerca contiene un mes o un año
function parseDateSearch(value) {

    const tokens = normalizeText(value).trim().split(/\s+/).filter(Boolean);

    let year = null;
    let month = null;

    const remainingTokens = [];

    tokens.forEach(token => {

        if (/^(19|20)\d{2}$/.test(token)) {

            year = Number(token);

        } else if (monthNames[token] !== undefined) {

            month = monthNames[token];

        } else {

            remainingTokens.push(token);

        }

    });

    return {
        year,
        month,
        text: remainingTokens.join(" ")
    };
}


// Extrae año y mes de la fecha de cada actividad
function getActivityDateParts(value) {

    const normalized = normalizeText(String(value || ""));

    const yearMatch = normalized.match(/\b(19|20)\d{2}\b/);

    const tokens = normalized.split(/[^a-z0-9]+/);

    let month = null;

    for (const token of tokens) {

        if (monthNames[token] !== undefined) {
            month = monthNames[token];
            break;
        }

    }

    // También admite fechas ISO: 2025-03-21
    if (month === null) {

        const isoMatch = normalized.match(/\b(?:19|20)\d{2}[-/](\d{1,2})/);

        if (isoMatch) {
            const numericMonth = Number(isoMatch[1]);

            if (numericMonth >= 1 && numericMonth <= 12) {
                month = numericMonth - 1;
            }
        }

    }

    return {
        year: yearMatch ? Number(yearMatch[0]) : null,
        month
    };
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

        // DATA DE L'ACTIVITAT
        const activityDate = getActivityDateParts(activity.date);

        // Any escrit al buscador
        if (
            dateSearch.year !== null &&
            activityDate.year !== dateSearch.year
        ) {
            return false;
        }

        // Mes escrit al buscador
        if (
            dateSearch.month !== null &&
            activityDate.month !== dateSearch.month
        ) {
            return false;
        }

        // Filtres de data independents ja existents
        if (
            filters.year !== null &&
            activityDate.year !== Number(filters.year)
        ) {
            return false;
        }

        if (
            filters.month !== null &&
            activityDate.month !== filters.month
        ) {
            return false;
        }

        // CERCA DE TEXT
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

// -----------------------------------------------------
// Aplica tots els filtres
// -----------------------------------------------------

function applyFilters() {

    state.filteredActivities = state.activities.filter(activity => {

        // -----------------------------
        // Centre
        // -----------------------------

        if (

            filters.center !== "all" &&

            activity.center !== filters.center

        ) {

            return false;

        }


        // -----------------------------
        // Cerca (iteració 2)
        // -----------------------------

        if (filters.search) {

            const haystack = normalizeText(

    [

        activity.title,

        activity.place,

        activity.poblacio,

        activity.center

    ].join(" ")

);

const search = normalizeText(filters.search);


            if (!haystack.includes(search)) {

                return false;

            }

        }


        // -----------------------------
        // Any (iteració 3)
        // -----------------------------

        if (filters.year) {

            const year = parseDate(activity.date).getFullYear();

            if (year !== filters.year) {

                return false;

            }

        }


        // -----------------------------
        // Mes (iteració 3)
        // -----------------------------

        if (filters.month !== null) {

            const month = parseDate(activity.date).getMonth();

            if (month !== filters.month) {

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


    // -----------------------------
    // Mapa
    // -----------------------------

    drawMarkers();


    // -----------------------------
    // Llista
    // -----------------------------

    renderActivityList();


    // -----------------------------
    // Gràfic
    // -----------------------------

    if (

        ui.chartContainer.style.display !== "none"

    ) {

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

        filters.year !== null ||

        filters.month !== null

    );

}
