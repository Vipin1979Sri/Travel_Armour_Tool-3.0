document.addEventListener('DOMContentLoaded', () => {
    const underwriterRadios = document.querySelectorAll('input[name="underwriter"]');
    const planSelect = document.getElementById('planSelect');
    const ageSelect = document.getElementById('ageSelect');
    const durationSelect = document.getElementById('durationSelect');
    const premiumForm = document.getElementById('premiumForm');
    const resultsDiv = document.getElementById('results');
    const docViewer = document.getElementById('doc-viewer');

    let plansData = [];

    // Underwriter to JSON file mapping
    const underwriterFileMap = {
        'ICICI Lombard': 'data/plans_ICICI.json',
        'Bajaj': 'data/plans_Bajaj.json',
        'IFFCO-TOKIO': 'data/plans_Iffco.json',
        'Niva Bupa': 'data/plans_Nivabupa.json'
    };

    function fetchPlansData(underwriter) {
        const filePath = underwriterFileMap[underwriter];
        console.log(`Fetching plans for ${underwriter} from ${filePath}`);
        
        fetch(filePath)
            .then(response => {
                console.log(`Response status: ${response.status}, OK: ${response.ok}`);
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                console.log(`Successfully loaded ${data.length} plans from ${underwriter}`);
                plansData = data;
                populatePlanSelect(plansData);
                planSelect.disabled = false;
            })
            .catch(error => {
                console.error('Error fetching plans:', error);
                console.error('Current location protocol:', window.location.protocol);
                
                let errorMsg = 'Failed to load plans data. ';
                if (window.location.protocol === 'file:') {
                    errorMsg += 'Please open this file using a local web server (not file://)';
                } else {
                    errorMsg += 'Please try again later.';
                }
                
                resultsDiv.innerHTML = `<p class="error-message">${errorMsg}</p>`;
                planSelect.innerHTML = '<option value="">Select Plan</option>';
                planSelect.disabled = true;
            });
    }

    function populatePlanSelect(plans) {
        planSelect.innerHTML = '<option value="">Select Plan</option>';
        const uniquePlanNames = [...new Set(plans.map(plan => plan.plan))];
        let highlightedPlanName = null;

        uniquePlanNames.forEach(planName => {
            const option = document.createElement('option');
            option.value = planName;
            option.textContent = planName;

            if (/iSilver Lite Plan/i.test(planName)) {
                option.classList.add('highlight-plan-option');
                if (!highlightedPlanName) {
                    highlightedPlanName = planName;
                }
            }

            planSelect.appendChild(option);
        });

        resetAgeAndDurationSelects();

        if (highlightedPlanName) {
            planSelect.value = highlightedPlanName;
            planSelect.dispatchEvent(new Event('change'));
        }
    }

    function resetAgeAndDurationSelects() {
        ageSelect.innerHTML = '<option value="">Select Age</option>';
        durationSelect.innerHTML = '<option value="">Select Duration</option>';
        ageSelect.disabled = true;
        durationSelect.disabled = true;
        resultsDiv.innerHTML = '';
        docViewer.style.display = 'none';
    }

    // Load default underwriter (ICICI Lombard) plans on page load
    fetchPlansData('ICICI Lombard');

    // Handle underwriter selection via radio buttons
    underwriterRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            const selectedUnderwriter = document.querySelector('input[name="underwriter"]:checked').value;
            fetchPlansData(selectedUnderwriter);
        });
    });

    planSelect.addEventListener('change', () => {
        const selectedPlanName = planSelect.value;
        if (selectedPlanName === "") {
            resetAgeAndDurationSelects();
            return;
        }

        const plansWithSelectedName = plansData.filter(p => p.plan === selectedPlanName);
        const uniqueAgeRanges = [...new Set(plansWithSelectedName.flatMap(p => p.age))];
        populateAgeSelect(uniqueAgeRanges);
        ageSelect.disabled = false;
        durationSelect.innerHTML = '<option value="">Select Duration</option>';
        durationSelect.disabled = true;
        resultsDiv.innerHTML = '';
        docViewer.style.display = 'none';
    });

    function populateAgeSelect(ages) {
        ageSelect.innerHTML = '<option value="">Select Age</option>';
        ages.forEach(age => {
            const option = document.createElement('option');
            option.value = age;
            option.textContent = age;
            ageSelect.appendChild(option);
        });
    }

    ageSelect.addEventListener('change', () => {
        const selectedPlanName = planSelect.value;
        const selectedAgeRange = ageSelect.value;

        if (selectedAgeRange === "") {
            durationSelect.innerHTML = '<option value="">Select Duration</option>';
            durationSelect.disabled = true;
            resultsDiv.innerHTML = '';
            docViewer.style.display = 'none';
            return;
        }

        const plansMatchingAge = plansData.filter(p => p.plan === selectedPlanName && p.age.includes(selectedAgeRange));
        const uniqueDurationRanges = [...new Set(plansMatchingAge.flatMap(p => p.duration))];
        populateDurationSelect(uniqueDurationRanges);
        durationSelect.disabled = false;
        resultsDiv.innerHTML = '';
        docViewer.style.display = 'none';
    });

    function populateDurationSelect(durations) {
        durationSelect.innerHTML = '<option value="">Select Duration</option>';
        durations.forEach(duration => {
            const option = document.createElement('option');
            option.value = duration;
            option.textContent = duration;
            durationSelect.appendChild(option);
        });
    }

    premiumForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const checkedRadio = document.querySelector('input[name="underwriter"]:checked');
        const selectedUnderwriter = checkedRadio ? checkedRadio.value : "";
        const selectedPlanName = planSelect.value;
        const selectedAgeRange = ageSelect.value;
        const selectedDurationRange = durationSelect.value;

        if (selectedUnderwriter === "" || selectedPlanName === "" || selectedAgeRange === "" || selectedDurationRange === "") {
            resultsDiv.innerHTML = '<p class="error-message">Please select an underwriter, plan, age, and duration.</p>';
            docViewer.style.display = 'none';
            return;
        }

        const matchingPlans = plansData.filter(p =>
            p.plan === selectedPlanName &&
            p.age.includes(selectedAgeRange) &&
            p.duration.includes(selectedDurationRange)
        );

        if (matchingPlans.length > 0) {
            function renderTable(mscVal) {
                let showNet = false; // MSC input removed, keep net payable hidden
                let tableHtml = `
                <div style="text-align:center;">
                    <h3 style="text-align:center;">${selectedPlanName}</h3>
                    <p style="text-align:center;"><strong>Underwriter:</strong> ${selectedUnderwriter} | <strong>Age:</strong> ${selectedAgeRange} | <strong>Duration:</strong> ${selectedDurationRange}</p>
                    <div style="overflow-x:auto; display:flex; justify-content:center;">
                    <table id="mscPremiumTable" style="margin:auto;">
                        <thead>
                            <tr style="text-align:center;">
                                <th style="text-align:center;">Select</th>
                                <th style="text-align:center;">Coverage</th>
                                <th style="text-align:center;">Assistance Charge</th>
                            </tr>
                        </thead>
                        <tbody>
                `;

                function calcNetPayable(premium, msc) {
                    const basicPrice = premium / 1.18;
                    const mscAmt = (basicPrice * msc) / 100;
                    const tds = mscAmt * 0.02;
                    return premium - mscAmt + tds;
                }

                matchingPlans.forEach((plan, index) => {
                    let premiumValue = 'N/A';
                    if (plan.premium && plan.premium[selectedAgeRange] && plan.premium[selectedAgeRange][selectedDurationRange]) {
                        premiumValue = plan.premium[selectedAgeRange][selectedDurationRange];
                        premiumValue = Math.round(premiumValue); // No decimals for Assistance Charge
                    }
                    tableHtml += `
                        <tr style="text-align:center;">
                            <td style="text-align:center;"><input type="radio" name="selectedPlan" value="${index}"></td>
                            <td style="text-align:center;">${plan.coverage}</td>
                            <td style="text-align:center;">₹${premiumValue}</td>
                        </tr>
                    `;
                });

                tableHtml += `
                        </tbody>
                    </table>
                    </div>
                </div>
                `;
                resultsDiv.innerHTML = tableHtml;

                // Add event listener for radio buttons to update docViewer
                const radioButtons = resultsDiv.querySelectorAll('input[name="selectedPlan"]');
                radioButtons.forEach(radio => {
                    radio.addEventListener('change', (event) => {
                        const previouslySelectedRow = resultsDiv.querySelector('tr.selected-row');
                        if (previouslySelectedRow) {
                            previouslySelectedRow.classList.remove('selected-row');
                        }
                        const currentRow = event.target.closest('tr');
                        if (currentRow) {
                            currentRow.classList.add('selected-row');
                        }
                        const selectedIndex = event.target.value;
                        const selectedPlan = matchingPlans[selectedIndex];
                        if (selectedPlan && selectedPlan.doc) {
                            docViewer.innerHTML = `<img src="${selectedPlan.doc}" alt="Policy Document">`;
                            docViewer.style.display = 'block';
                        } else {
                            docViewer.style.display = 'none';
                        }
                        const premiumValueForMSC = selectedPlan.premium[selectedAgeRange][selectedDurationRange];
                        localStorage.setItem('selectedPremiumForMSC', premiumValueForMSC ? premiumValueForMSC.toFixed(0) : '0');
                    });
                });

                // Optionally, pre-select the first radio button and display its document
                if (radioButtons.length > 0) {
                    radioButtons[0].checked = true;
                    const firstRow = radioButtons[0].closest('tr');
                    if (firstRow) {
                        firstRow.classList.add('selected-row');
                    }
                    const selectedPlan = matchingPlans[0];
                    if (selectedPlan && selectedPlan.doc) {
                        docViewer.innerHTML = `<img src="${selectedPlan.doc}" alt="Policy Document">`;
                        docViewer.style.display = 'block';
                    } else {
                        docViewer.style.display = 'none';
                    }
                    const premiumValueForMSC = selectedPlan.premium[selectedAgeRange][selectedDurationRange];
                    localStorage.setItem('selectedPremiumForMSC', premiumValueForMSC ? premiumValueForMSC.toFixed(0) : '0');
                }
            }
            renderTable(0);
        } else {
            resultsDiv.innerHTML = '<p class="error-message">No matching plans found for the selected criteria.</p>';
            docViewer.style.display = 'none';
        }
    });

    // Add a clear form button
    const clearButton = document.createElement('button');
    clearButton.textContent = 'Clear Form';
    clearButton.type = 'button';
    clearButton.classList.add('clear-button'); // Add a class for styling
    premiumForm.appendChild(clearButton);

    clearButton.addEventListener('click', () => {
        // Uncheck all radio buttons
        underwriterRadios.forEach(radio => radio.checked = false);
        planSelect.value = "";
        planSelect.disabled = true;
        resetAgeAndDurationSelects();
        resultsDiv.innerHTML = '';
        docViewer.style.display = 'none';
        localStorage.removeItem('selectedPremiumForMSC');
    });

    // Shared Functions (for footer buttons)
    window.getCanvas = function() {
        const shareableContent = document.getElementById('shareable-content');
        return html2canvas(shareableContent, { scale: 2 }); // Increase scale for better quality
    };

    window.shareViaEmail = function() {
        // Direct image attachment via mailto: is not reliably supported.
        // User can download the PNG and attach it manually.
        const subject = "Travel Armour Premium Calculation";
        const body = "Please find the premium calculation. (Image needs to be attached manually after downloading)";
        window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    window.shareViaWhatsApp = function() {
        // Direct image attachment via WhatsApp Web API is not supported with data URLs.
        // User can download the PNG and share it manually.
        const text = "Travel Armour Premium Calculation. (Image needs to be shared manually after downloading)";
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`);
    };

    window.downloadAsPNG = function() {
        getCanvas().then(canvas => {
            const link = document.createElement('a');
            link.download = 'travel-armour-calculator.png';
            link.href = canvas.toDataURL('image/png', 1.0); // Specify image type and quality
            link.click();
        });
    };
});