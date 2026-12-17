
// =====================================================
// INTERFÍCIE D'USUARI
// =====================================================


// =====================================================
// ELEMENTS
// =====================================================

const ui = {

    panel: document.getElementById("centerPanel"),

    cap: document.querySelector(".cap"),

    activityList: document.getElementById("activityList"),

    centerSelect: document.getElementById("centerSelect"),

    selectDisplay: document.querySelector(
        "#centerSelect .select-display"
    ),

    selectOptions: document.querySelectorAll(
        "#centerSelect .select-option"
    ),

    btnMap: document.getElementById("viewMap"),

    btnChart: document.getElementById("viewChart"),

    map: document.getElementById("map"),

    searchInput: document.getElementById("searchInput"),

    chartContainer: document.getElementById("chartContainer")

};


// =====================================================
// CONFIGURACIÓ RESPONSIVE
// =====================================================

const MOBILE_QUERY = "(max-width: 768px)";

function isMobile() {

    return window.matchMedia(MOBILE_QUERY).matches;

}

// Vista inicial en mòbil
let currentMobileView = "list";

// Estat inicial del viewport
let previousIsMobile = isMobile();


// =====================================================
// SELECTOR DE CENTRES
// =====================================================

function initCenterSelector() {

    ui.selectOptions.forEach(option => {

        const dot = document.createElement("span");

        dot.className = "color-dot";

        dot.style.background = getCenterColor(
            option.dataset.value
        );

        option.prepend(dot);

    });


    ui.selectDisplay.addEventListener("click", () => {

        ui.centerSelect.classList.toggle("open");

    });


    ui.selectOptions.forEach(option => {

        option.addEventListener("click", () => {

            filters.center = option.dataset.value;

            updateCenterSelector();

            refreshUI();

        });

    });


    document.addEventListener("click", event => {

        if (!ui.centerSelect.contains(event.target)) {

            ui.centerSelect.classList.remove("open");

        }

    });

}


// =====================================================
// ACTUALITZAR SELECTOR
// =====================================================

function updateCenterSelector() {

    ui.centerSelect.classList.remove("open");


    if (filters.center === "all") {

        ui.selectDisplay.innerHTML = `

            <span
                class="color-dot"
                style="background:#666">
            </span>

            Tots els centres educatius

        `;

        return;

    }


    const color = getCenterColor(filters.center);

    ui.selectDisplay.innerHTML = `

        <span
            class="color-dot"
            style="background:${color}">
        </span>

        Centre educatiu: ${filters.center}

    `;

}


// =====================================================
// LLISTA D'ACTIVITATS
// =====================================================

function renderActivityList() {

    ui.activityList.innerHTML = "";

    const activities = sortActivitiesByDate(
        state.filteredActivities
    );


    if (activities.length === 0) {

        ui.activityList.innerHTML = `

            <div class="activity-item">
                No s'han trobat activitats.
            </div>

        `;

        return;

    }


    activities.forEach(activity => {

        const div = document.createElement("div");

        div.className = "activity-item";

        div.dataset.id = activity.id || "";

        div.innerHTML = `

            <strong>${activity.title}</strong>

            <span>${activity.place}</span><br>

            <span>${activity.date} · ${activity.center}</span>

        `;


        div.addEventListener("click", () => {

            document
                .querySelectorAll(".activity-item.active")
                .forEach(item => {
                    item.classList.remove("active");
                });

            div.classList.add("active");

            selectMarker(activity);

        });


        ui.activityList.appendChild(div);

    });

}


// =====================================================
// MARCAR ACTIVITAT ACTIVA
// =====================================================

function setActiveActivity(activity) {

    document
        .querySelectorAll(".activity-item.active")
        .forEach(item => {
            item.classList.remove("active");
        });


    const items = ui.activityList.querySelectorAll(
        ".activity-item"
    );


    items.forEach(item => {

        if (item.dataset.id === (activity.id || "")) {

            item.classList.add("active");

            item.scrollIntoView({

                block: "nearest",

                behavior: "smooth"

            });

        }

    });

}


// =====================================================
// CANVI DE VISTA
// =====================================================

function initViewButtons() {

    ui.btnMap.addEventListener("click", showMap);

    ui.btnChart.addEventListener("click", showChart);


    // ESTAT INICIAL

    if (isMobile()) {

        showList();

    } else {

        showMap();

    }


    // CANVI DE VIEWPORT

    window.addEventListener("resize", () => {

        const mobile = isMobile();

        // Només actuem quan es travessa el breakpoint
        if (mobile !== previousIsMobile) {

            previousIsMobile = mobile;

            if (mobile) {

                // En entrar en mòbil, mostrar la llista
                showList();

            } else {

                // En entrar en escriptori, mostrar el mapa
                showMap();

            }

        }

        updateMobileLayout();

    });

}


// =====================================================
// ACTUALITZAR LAYOUT MÒBIL
// =====================================================

function updateMobileLayout() {

    if (!isMobile()) {

        document.documentElement.style.removeProperty(
            "--mobile-cap-height"
        );

        return;

    }


    const capHeight = ui.cap.offsetHeight;

    document.documentElement.style.setProperty(
        "--mobile-cap-height",
        `${capHeight}px`
    );


    // Recalcular mapa si està visible
    if (currentMobileView === "map") {

        requestAnimationFrame(() => {

            refs.map.invalidateSize();

        });

    }

}


// =====================================================
// MOSTRAR LLISTA
// =====================================================

function showList() {

    currentMobileView = "list";

    ui.panel.classList.remove("mobile-view-active");

    ui.map.style.display = "none";

    ui.chartContainer.style.display = "none";

    ui.btnMap.classList.remove("active");

    ui.btnChart.classList.remove("active");

}


// =====================================================
// MOSTRAR MAPA
// =====================================================

function showMap() {

    // En mòbil, tornar a la llista si el mapa ja està actiu
    if (
        isMobile() &&
        currentMobileView === "map"
    ) {

        showList();

        return;

    }


    if (isMobile()) {

        currentMobileView = "map";

        ui.panel.classList.add("mobile-view-active");

    } else {

        ui.panel.classList.remove("mobile-view-active");

    }


    ui.map.style.display = "block";

    ui.chartContainer.style.display = "none";


    ui.btnMap.classList.add("active");

    ui.btnChart.classList.remove("active");


    if (isMobile()) {

        updateMobileLayout();

        // Leaflet ha de recalcular les dimensions
        requestAnimationFrame(() => {

            refs.map.invalidateSize();

        });

    }

}


// =====================================================
// MOSTRAR GRÀFIC
// =====================================================

function showChart() {

    // En mòbil, tornar a la llista si el gràfic ja està actiu
    if (
        isMobile() &&
        currentMobileView === "chart"
    ) {

        showList();

        return;

    }


    if (isMobile()) {

        currentMobileView = "chart";

        ui.panel.classList.add("mobile-view-active");

    } else {

        ui.panel.classList.remove("mobile-view-active");

    }


    ui.map.style.display = "none";

    ui.chartContainer.style.display = "block";


    ui.btnChart.classList.add("active");

    ui.btnMap.classList.remove("active");


    requestAnimationFrame(() => {

        renderChart();

    });

}


// =====================================================
// CERCA
// =====================================================

function initSearch() {

    if (!ui.searchInput) return;


    ui.searchInput.addEventListener("input", event => {

        filters.search = event.target.value;

        refreshUI();

    });

}


// =====================================================
// INICIALITZACIÓ
// =====================================================

function initUI() {

    initCenterSelector();

    initSearch();

    initViewButtons();

    updateCenterSelector();

}
