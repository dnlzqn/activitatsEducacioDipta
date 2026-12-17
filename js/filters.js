// =====================================================
// FILTRES
// =====================================================


// =====================================================
// CERCA PER TEXT I DATA
// =====================================================

const monthNames = {
    gener: 0, enero: 0, jan: 0, ene: 0, gen: 0,
    febrer: 1, febrero: 1, feb: 1,
    marc: 2, marzo: 2, mar: 2,
    abril: 3, abr: 3,
    maig: 4, mayo: 4, may: 4,
    juny: 5, junio: 5, jun: 5,
    juliol: 6, julio: 6, jul: 6,
    agost: 7, agosto: 7, ago: 7,
    setembre: 8, septiembre: 8, sep: 8,
    octubre: 9, oct: 9,
    novembre: 10, noviembre: 10, nov: 10,
    desembre: 11, diciembre: 11, dec: 11
};


// Separa los términos de fecha del resto de la búsqueda
function parseDateSearch(value) {

    // Conservamos el texto original para detectar las barras
    let query = String(value || "").trim();

    let year = null;
    let month = null;
    let day = null;

    // DD/MM/YYYY
    const fullDate = query.match(
        /\b(\d{1,2})\/(\d{1,2})\/((?:19|20)\d{2})\b/
    );

    if (fullDate) {
        day = Number(fullDate[1]);
        month = Number(fullDate[2]) - 1;
        year = Number(fullDate[3]);

        query = query.replace(fullDate[0], " ");
    }

    // MM/YYYY
    else {
        const monthYear = query.match(
            /\b(\d{1,2})\/((?:19|20)\d{2})\b/
        );

        if (monthYear) {
            month = Number(monthYear[1]) - 1;
            year = Number(monthYear[2]);

            query = query.replace(monthYear[0], " ");
        }
    }

    // Normalizamos solamente el texto que queda
    query = normalizeText(query);

    // YYYY
    if (year === null) {
        const yearMatch = query.match(/\b(19|20)\d{2}\b/);

        if (yearMatch) {
            year = Number(yearMatch[0]);
            query = query.replace(yearMatch[0], " ");
        }
    }

    // Mes escrito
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


// Extrae todas las fechas de la columna date
function getActivityDates(value) {

    const dateString = String(value || "");

    const matches = dateString.match(
        /\b(?:\d{1,2}[/-]\d{1,2}[/-](?:19|20)\d{2}|(?:19|20)\d{2}-\d{1,2}-\d{1,2})\b/g
    ) || [];

    return matches.map(date => {

        let year, month, day;

        if (/^\d{4}-/.test(date)) {
            const parts = date.split("-");
            year = Number(parts[0]);
            month = Number(parts[1]) - 1;
            day = Number(parts[2]);
        } else {
            const parts = date.split(/[/-]/);
            day = Number(parts[0]);
            month = Number(parts[1]) - 1;
            year = Number(parts[2]);
        }

        return { day, month, year };

    });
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

        // DATES
        const activityDates = getActivityDates(activity.date);

        const hasDateFilter =
            dateSearch.year !== null ||
            dateSearch.month !== null ||
            dateSearch.day !== null ||
            (filters.year != null && filters.year !== "") ||
            (filters.month != null && filters.month !== "");

        if (hasDateFilter) {

            const matchesDate = activityDates.some(date => {

                if (
                    dateSearch.year !== null &&
                    date.year !== dateSearch.year
                ) return false;

                if (
                    dateSearch.month !== null &&
                    date.month !== dateSearch.month
                ) return false;

                if (
                    dateSearch.day !== null &&
                    date.day !== dateSearch.day
                ) return false;

                if (
                    filters.year != null &&
                    filters.year !== "" &&
                    date.year !== Number(filters.year)
                ) return false;

                if (
                    filters.month != null &&
                    filters.month !== "" &&
                    date.month !== Number(filters.month)
                ) return false;

                return true;
            });

            if (!matchesDate) return false;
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
