
const transactionInput = document.getElementById("transactionInput");
const arrayContainer = document.getElementById("arrayContainer");

let selectedAlgorithm = "shell";
let sortingResult = null;
let currentStep = 0;
let playTimer = null;

const elements = {
    totalRecords: document.getElementById("totalRecords"),
    currentGap: document.getElementById("currentGap"),
    comparisons: document.getElementById("comparisons"),
    rightComparisons: document.getElementById("rightComparisons"),
    sortStatus: document.getElementById("sortStatus"),
    statusDescription: document.getElementById("statusDescription"),
    stepCounter: document.getElementById("stepCounter"),
    stepMessage: document.getElementById("stepMessage"),
    originalOutput: document.getElementById("originalOutput"),
    sortedOutput: document.getElementById("sortedOutput"),
    selectedAlgorithm: document.getElementById("selectedAlgorithm"),
    algorithmDescription: document.getElementById("algorithmDescription"),
    timeComplexity: document.getElementById("timeComplexity"),
    spaceComplexity: document.getElementById("spaceComplexity"),
    passes: document.getElementById("passes"),
    executionTime: document.getElementById("executionTime"),
    progressFill: document.getElementById("progressFill"),
    progressLabel: document.getElementById("progressLabel")
};

const buttons = {
    start: document.getElementById("startButton"),
    previous: document.getElementById("previousButton"),
    next: document.getElementById("nextButton"),
    play: document.getElementById("playButton"),
    reset: document.getElementById("resetButton"),
    random: document.getElementById("randomButton")
};


// STOP AUTOMATIC PLAYBACK
function stopPlaying() {
    if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
    }

    buttons.play.textContent = "▶ Play";
}


// VALIDATE TRANSACTION IDS
function getTransactionIds() {
    const text = transactionInput.value.trim();

    if (!text) {
        throw new Error("Please enter transaction IDs.");
    }

    const parts = text.split(",").map(value => value.trim());

    if (parts.some(value => !/^\d+$/.test(value))) {
        throw new Error(
            "Enter only positive whole numbers separated by commas."
        );
    }

    const ids = parts.map(Number);

    if (ids.length > 100) {
        throw new Error("You can enter a maximum of 100 transaction IDs.");
    }

    if (ids.some(value => !Number.isSafeInteger(value) || value <= 0)) {
        throw new Error("Transaction IDs must be positive safe integers.");
    }

    if (new Set(ids).size !== ids.length) {
        throw new Error("Please enter unique transaction IDs.");
    }

    return ids;
}


// FORMAT EXECUTION TIME
function formatSortTime(milliseconds) {
    const time = Number(milliseconds);

    if (!Number.isFinite(time) || time < 0) {
        return "Unavailable";
    }

    return `${time.toFixed(4)} ms`;
}


// UPDATE SELECTED ALGORITHM INFORMATION
function updateAlgorithmInfo() {
    if (selectedAlgorithm === "shell") {

        elements.selectedAlgorithm.textContent = "Shell Sort";

        elements.algorithmDescription.textContent =
            "Shell Sort compares elements separated by a gap and gradually " +
            "reduces the gap until it reaches one.";

        elements.timeComplexity.textContent = "O(n²)*";
        elements.spaceComplexity.textContent = "O(1)";

    } else {

        elements.selectedAlgorithm.textContent = "Radix Sort";

        elements.algorithmDescription.textContent =
            "Radix Sort sorts numbers digit by digit, starting from the " +
            "least significant digit.";

        elements.timeComplexity.textContent = "O(d × (n + b))";
        elements.spaceComplexity.textContent = "O(n + b)";
    }
}


// ALGORITHM SELECTION
document.querySelectorAll(".algorithm-button").forEach(button => {

    button.addEventListener("click", () => {

        stopPlaying();

        selectedAlgorithm = button.dataset.algorithm;

        document.querySelectorAll(".algorithm-button").forEach(item => {
            item.classList.remove("selected");
        });

        button.classList.add("selected");

        updateAlgorithmInfo();
        resetVisualizer();
    });

});


// START SORTING
async function startSorting() {

    stopPlaying();

    let ids;

    try {
        ids = getTransactionIds();
    } catch (error) {
        alert(error.message);
        return;
    }

    buttons.start.disabled = true;
    buttons.start.textContent = "Sorting...";

    try {

        const endpoint = selectedAlgorithm === "shell"
            ? "/api/shell-sort"
            : "/api/radix-sort";

        const response = await fetch(endpoint, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                transaction_ids: ids
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Sorting failed.");
        }

        sortingResult = data;
        currentStep = 0;

        // DASHBOARD STATISTICS
        elements.totalRecords.textContent = data.original.length;

        const comparisonValue =
            data.comparisons === 0 && selectedAlgorithm === "radix"
                ? "N/A"
                : data.comparisons;

        elements.comparisons.textContent = comparisonValue;

        elements.rightComparisons.textContent = comparisonValue;

        elements.passes.textContent = data.passes;

        // ACTUAL BACKEND EXECUTION TIME
        elements.executionTime.textContent =
            formatSortTime(data.execution_time_ms);

        // ALGORITHM COMPLEXITY
        elements.timeComplexity.textContent = data.time_complexity;
        elements.spaceComplexity.textContent = data.space_complexity;

        // TRANSACTION OUTPUT
        elements.originalOutput.textContent =
            data.original.join(", ");

        elements.sortedOutput.textContent =
            "Sorting in progress...";

        // STATUS
        elements.sortStatus.textContent = "Running";
        elements.statusDescription.textContent = "Algorithm started";

        // BUTTONS
        buttons.previous.disabled = false;
        buttons.next.disabled = false;
        buttons.play.disabled = false;

        renderStep();

    } catch (error) {

        alert(error.message);

    } finally {

        buttons.start.disabled = false;
        buttons.start.textContent = "▶ Start Sorting";

    }
}


// RENDER CURRENT SORTING STEP
function renderStep() {

    if (!sortingResult) return;

    const steps = sortingResult.steps;
    const step = steps[currentStep];

    if (!step) return;

    const values = step.array;
    const activeIndices = step.active || [];

    const maxValue = Math.max(...values, 1);

    arrayContainer.innerHTML = "";

    values.forEach((value, index) => {

        const item = document.createElement("div");
        item.className = "array-item";

        const bar = document.createElement("div");
        bar.className = "array-bar";

        const height = Math.max(25, (value / maxValue) * 115);

        bar.style.height = `${height}px`;
        bar.textContent = value;

        if (step.type === "complete") {
            bar.classList.add("sorted");
        } else if (activeIndices.includes(index)) {
            bar.classList.add("active");
        }

        const indexLabel = document.createElement("span");
        indexLabel.className = "array-index";
        indexLabel.textContent = index;

        item.appendChild(bar);
        item.appendChild(indexLabel);

        arrayContainer.appendChild(item);

    });


    // STEP INFORMATION
    elements.stepCounter.textContent =
        `Step ${currentStep + 1} / ${steps.length}`;

    elements.stepMessage.textContent = step.message;

    elements.currentGap.textContent =
        step.gap === null || step.gap === undefined
            ? "—"
            : step.gap;


    // PROGRESS
    const progress = Math.round(
        ((currentStep + 1) / steps.length) * 100
    );

    elements.progressFill.style.width = `${progress}%`;
    elements.progressLabel.textContent = `${progress}% completed`;


    // NAVIGATION BUTTONS
    buttons.previous.disabled = currentStep === 0;

    buttons.next.disabled =
        currentStep === steps.length - 1;


    // COMPLETED SORTING
    if (step.type === "complete") {

        elements.sortStatus.textContent = "Completed";

        elements.statusDescription.textContent =
            "Sorting successful";

        elements.sortedOutput.textContent =
            sortingResult.sorted.join(", ");

        elements.progressFill.style.width = "100%";

        elements.progressLabel.textContent =
            "100% completed";

        stopPlaying();

    } else {

        elements.sortStatus.textContent = "Running";

        elements.statusDescription.textContent =
            "Processing records";

        elements.sortedOutput.textContent =
            "Sorting in progress...";
    }

}


// NEXT STEP
function nextStep() {

    if (!sortingResult) return;

    if (currentStep < sortingResult.steps.length - 1) {

        currentStep++;

        renderStep();

    }
}


// PREVIOUS STEP
function previousStep() {

    if (!sortingResult) return;

    if (currentStep > 0) {

        currentStep--;

        renderStep();

    }
}


// PLAY / PAUSE
function togglePlay() {

    if (!sortingResult) return;

    if (playTimer) {

        stopPlaying();

        return;
    }

    if (currentStep === sortingResult.steps.length - 1) {

        currentStep = 0;

        renderStep();
    }

    buttons.play.textContent = "Ⅱ Pause";

    playTimer = setInterval(() => {

        if (currentStep < sortingResult.steps.length - 1) {

            currentStep++;

            renderStep();

        } else {

            stopPlaying();

        }

    }, 700);

}


// RESET VISUALIZER
function resetVisualizer() {

    stopPlaying();

    sortingResult = null;
    currentStep = 0;

    arrayContainer.innerHTML =
        '<p class="empty-message">Start sorting to see the visualization.</p>';

    elements.totalRecords.textContent = "0";
    elements.currentGap.textContent = "—";

    elements.comparisons.textContent = "0";
    elements.rightComparisons.textContent = "0";

    elements.sortStatus.textContent = "Ready";

    elements.statusDescription.textContent =
        "Waiting to start";

    elements.stepCounter.textContent = "Step 0 / 0";

    elements.stepMessage.textContent =
        "Enter transaction IDs and click Start Sorting.";

    elements.sortedOutput.textContent = "Not sorted yet";

    elements.progressFill.style.width = "0%";

    elements.progressLabel.textContent =
        "0% completed";

    elements.passes.textContent = "0";

    elements.executionTime.textContent =
        "0.0000 ms";

    buttons.previous.disabled = true;
    buttons.next.disabled = true;
    buttons.play.disabled = true;

    try {

        const ids = getTransactionIds();

        elements.originalOutput.textContent =
            ids.join(", ");

        elements.totalRecords.textContent =
            ids.length;

    } catch {

        elements.originalOutput.textContent =
            "Invalid input";

    }

}


// GENERATE RANDOM TRANSACTION IDS
function generateRandomIds() {

    const ids = new Set();

    while (ids.size < 8) {

        ids.add(Math.floor(Math.random() * 900) + 100);

    }

    transactionInput.value = [...ids].join(", ");

    resetVisualizer();

}


// EVENT LISTENERS
buttons.start.addEventListener("click", startSorting);

buttons.next.addEventListener("click", nextStep);

buttons.previous.addEventListener("click", previousStep);

buttons.play.addEventListener("click", togglePlay);

buttons.reset.addEventListener("click", resetVisualizer);

buttons.random.addEventListener("click", generateRandomIds);

transactionInput.addEventListener("input", () => {
    resetVisualizer();
});


// INITIALIZE DASHBOARD
updateAlgorithmInfo();

resetVisualizer();
