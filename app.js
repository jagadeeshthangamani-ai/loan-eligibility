/**
 * AuraLoan - App Logic Controller
 * Manages SPA routing, Wizard forms, Chart.js integrations, Admin settings, and Logs.
 */

document.addEventListener('DOMContentLoaded', () => {
  
  // App-level State
  let currentStep = 1;
  let selectedLoanType = '';
  let activeWeightsOverride = null; // Stores overridden weights if customized
  let trainingChartInstance = null;
  let weightsChartInstance = null;
  let categoriesChartInstance = null;
  
  // DOM Elements - Routing & Nav
  const navPortal = document.getElementById('nav-portal');
  const navSandbox = document.getElementById('nav-sandbox');
  const navAdmin = document.getElementById('nav-admin');
  const navHistory = document.getElementById('nav-history');
  
  const portalSection = document.getElementById('portal-section');
  const sandboxSection = document.getElementById('sandbox-section');
  const adminSection = document.getElementById('admin-section');
  const historySection = document.getElementById('history-section');
  
  const sections = [portalSection, sandboxSection, adminSection, historySection];
  const navItems = [navPortal, navSandbox, navAdmin, navHistory];

  // DOM Elements - Wizard Portal
  const loanSelectorView = document.getElementById('loan-selector-view');
  const loanFormView = document.getElementById('loan-form-view');
  const loanLoadingView = document.getElementById('loan-loading-view');
  const loanResultsView = document.getElementById('loan-results-view');
  const formLoanBadge = document.getElementById('form-loan-badge');
  const btnBackToSelector = document.getElementById('btn-back-to-selector');
  const wizardForm = document.getElementById('loan-application-form');
  const btnWizardPrev = document.getElementById('btn-wizard-prev');
  const btnWizardNext = document.getElementById('btn-wizard-next');
  const btnWizardSubmit = document.getElementById('btn-wizard-submit');
  const wizardProgressNodes = document.querySelectorAll('.wizard-step-node');
  const wizardProgressBarFill = document.getElementById('wizard-progress-bar');
  
  // DOM Elements - Results View
  const resultsCardContainer = document.getElementById('results-card-container');
  const resultsStatusIconBox = document.getElementById('results-status-icon-box');
  const resultsStatusIcon = document.getElementById('results-status-icon');
  const resultsDecisionText = document.getElementById('results-decision-text');
  const resultsNameText = document.getElementById('results-name-text');
  const resultsReasonsList = document.getElementById('results-reasons-list');
  const resultsRecRecommendationText = document.getElementById('results-recommendation-text');
  
  const metricRequestedAmount = document.getElementById('metric-requested-amount');
  const metricMaxEligible = document.getElementById('metric-max-eligible');
  const metricEstimatedEMI = document.getElementById('metric-estimated-emi');
  const metricInterestRate = document.getElementById('metric-interest-rate');
  
  // DOM Elements - Interactive EMI Calc
  const calcSliderAmount = document.getElementById('calc-slider-amount');
  const calcSliderTenure = document.getElementById('calc-slider-tenure');
  const calcSliderRate = document.getElementById('calc-slider-rate');
  const calcValAmount = document.getElementById('calc-val-amount');
  const calcValTenure = document.getElementById('calc-val-tenure');
  const calcValRate = document.getElementById('calc-val-rate');
  const calcRecomputedEMI = document.getElementById('calc-recomputed-emi');
  
  // DOM Elements - History
  const historyTableBody = document.getElementById('history-table-body');
  const historyEmptyState = document.getElementById('history-empty-state');
  const btnClearHistory = document.getElementById('btn-clear-history');
  const historySearchInput = document.getElementById('history-search-input');
  const historyFilterType = document.getElementById('history-filter-type');
  const historyFilterStatus = document.getElementById('history-filter-status');
  
  // DOM Elements - Sandbox
  const sandboxModelBadge = document.getElementById('sandbox-model-badge');
  const sidebarStatusDot = document.getElementById('sidebar-status-dot');
  const sidebarStatusText = document.getElementById('sidebar-status-text');
  const sidebarTrainBtn = document.getElementById('sidebar-train-btn');
  const sandboxLoanTypeSelect = document.getElementById('sandbox-loan-type');
  const sandboxEpochsSlider = document.getElementById('sandbox-epochs');
  const sandboxLrSlider = document.getElementById('sandbox-lr');
  const sandboxSizeSlider = document.getElementById('sandbox-data-size');
  const valEpochs = document.getElementById('val-epochs');
  const valLr = document.getElementById('val-lr');
  const valSize = document.getElementById('val-data-size');
  const btnSandboxTrain = document.getElementById('btn-sandbox-train');
  const trainingMetricsPanel = document.getElementById('training-metrics-panel');
  const metricTrainEpochs = document.getElementById('metric-train-epochs');
  const metricTrainLoss = document.getElementById('metric-train-loss');
  const metricTrainAccuracy = document.getElementById('metric-train-accuracy');
  const trainingProgressFill = document.getElementById('training-progress-fill');
  const manualWeightsList = document.getElementById('manual-weights-list');
  const btnResetWeights = document.getElementById('btn-reset-weights');
  const btnRefreshExplorer = document.getElementById('btn-refresh-explorer');
  
  // DOM Elements - Admin Config
  const adminConfigForm = document.getElementById('admin-config-form');
  const adminMinCredit = document.getElementById('admin-min-credit');
  const adminMaxDti = document.getElementById('admin-max-dti');
  const adminMinBizAge = document.getElementById('admin-min-biz-age');
  const valAdminMinCredit = document.getElementById('val-admin-min-credit');
  const valAdminMaxDti = document.getElementById('val-admin-max-dti');
  const valAdminMinBizAge = document.getElementById('val-admin-min-biz-age');
  
  // Set Current Date in Header
  const options = { month: 'long', day: 'numeric', year: 'numeric' };
  document.getElementById('header-date').innerText = new Date().toLocaleDateString('en-US', options);

  // Initialize System configuration in Admin Inputs
  function syncAdminInputs() {
    const config = window.LoanPredictor.config;
    adminMinCredit.value = config.minCreditScore;
    valAdminMinCredit.innerText = config.minCreditScore;
    adminMaxDti.value = Math.round(config.maxDTIRatio * 100);
    valAdminMaxDti.innerText = `${Math.round(config.maxDTIRatio * 100)}%`;
    adminMinBizAge.value = config.minBusinessAge;
    valAdminMinBizAge.innerText = `${config.minBusinessAge} Years`;
    
    document.getElementById('rate-home').value = config.interestRates.Home;
    document.getElementById('rate-vehicle').value = config.interestRates.Vehicle;
    document.getElementById('rate-education').value = config.interestRates.Education;
    document.getElementById('rate-personal').value = config.interestRates.Personal;
    document.getElementById('rate-business').value = config.interestRates.Business;
    document.getElementById('rate-agricultural').value = config.interestRates.Agricultural;
  }

  // ==========================================================================
  // ROUTING & MENU MANAGEMENT
  // ==========================================================================
  function switchView(targetSection, targetNavItem) {
    sections.forEach(section => section.classList.remove('active'));
    navItems.forEach(nav => nav.classList.remove('active'));
    
    targetSection.classList.add('active');
    targetNavItem.classList.add('active');

    // Smooth scroll the content wrapper to the top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Trigger specific chart updates if navigating to certain pages
    if (targetSection === adminSection) {
      updateAdminDashboard();
    } else if (targetSection === sandboxSection) {
      updateWeightsChart();
      updateExplorerTable();
    } else if (targetSection === historySection) {
      loadHistoryTable();
    }
  }

  document.querySelector('.brand').addEventListener('click', () => { 
    // Reset wizard back to selection view
    loanFormView.classList.remove('active');
    loanLoadingView.classList.remove('active');
    loanResultsView.classList.remove('active');
    loanSelectorView.classList.add('active');
    switchView(portalSection, navPortal); 
  });

  navPortal.addEventListener('click', (e) => { 
    e.preventDefault(); 
    // Reset wizard back to selection view
    loanFormView.classList.remove('active');
    loanLoadingView.classList.remove('active');
    loanResultsView.classList.remove('active');
    loanSelectorView.classList.add('active');
    switchView(portalSection, navPortal); 
  });
  navSandbox.addEventListener('click', (e) => { e.preventDefault(); switchView(sandboxSection, navSandbox); });
  navAdmin.addEventListener('click', (e) => { e.preventDefault(); switchView(adminSection, navAdmin); });
  navHistory.addEventListener('click', (e) => { e.preventDefault(); switchView(historySection, navHistory); });

  // ==========================================================================
  // INITIALIZE / AUTO-TRAIN MODELS ON LOAD
  // ==========================================================================
  async function autoTrainOnLoad() {
    sidebarStatusText.innerText = "Model: Training...";
    sidebarStatusDot.className = "status-dot pulsing bg-rose";
    
    try {
      await window.LoanPredictor.initModels();
      
      // Update UI Status Indicators
      sidebarStatusDot.className = "status-dot bg-emerald";
      sidebarStatusText.innerText = "Model: Trained";
      sidebarTrainBtn.innerHTML = `<i class="fa-solid fa-check"></i> Trained`;
      sidebarTrainBtn.disabled = true;
      
      sandboxModelBadge.className = "sandbox-model-badge badge-green";
      sandboxModelBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Model: Trained`;
      
      updateWeightsChart();
      updateExplorerTable();
    } catch(e) {
      console.error("Auto train failed", e);
      sidebarStatusText.innerText = "Model: Error";
    }
  }

  // Bind Quick Train Sidebar Button
  sidebarTrainBtn.addEventListener('click', () => {
    switchView(sandboxSection, navSandbox);
    trainModelInSandbox();
  });

  // ==========================================================================
  // WIZARD WORKFLOW MANAGEMENT
  // ==========================================================================
  
  // Card selections on Intro view
  document.querySelectorAll('.loan-card').forEach(card => {
    card.addEventListener('click', () => {
      selectedLoanType = card.getAttribute('data-loan-type');
      setupWizardForLoanType(selectedLoanType);
    });
  });

  function setupWizardForLoanType(type) {
    currentStep = 1;
    // Set Header
    let iconClass = 'fa-house-chimney';
    if (type === 'Vehicle') iconClass = 'fa-car';
    else if (type === 'Education') iconClass = 'fa-graduation-cap';
    else if (type === 'Personal') iconClass = 'fa-user-tie';
    else if (type === 'Business') iconClass = 'fa-briefcase';
    else if (type === 'Agricultural') iconClass = 'fa-wheat-awn';

    formLoanBadge.innerHTML = `<i class="fa-solid ${iconClass}"></i> ${type} Loan Application`;

    // Reset Form Fields & Validations
    wizardForm.reset();
    document.querySelectorAll('.form-group').forEach(grp => grp.classList.remove('invalid'));

    // Adjust Loan Tenure & Amount validation limits dynamically based on loan type
    const tenureInput = document.getElementById('input-loan-tenure');
    const tenureMsg = document.getElementById('tenure-validation-msg');
    const amountInput = document.getElementById('input-loan-amount');
    const ageInput = document.getElementById('input-age');
    const ageMsg = document.getElementById('age-validation-msg');

    if (type === 'Home') {
      tenureInput.max = 30;
      tenureMsg.innerText = "Tenure must be between 1 and 30 years";
      amountInput.max = 10000000;
      ageInput.min = 21; ageInput.max = 65;
      ageMsg.innerText = "Age must be between 21 and 65 years";
    } else if (type === 'Vehicle') {
      tenureInput.max = 7;
      tenureMsg.innerText = "Tenure must be between 1 and 7 years";
      amountInput.max = 2000000;
      ageInput.min = 18; ageInput.max = 70;
      ageMsg.innerText = "Age must be between 18 and 70 years";
    } else if (type === 'Education') {
      tenureInput.max = 15;
      tenureMsg.innerText = "Tenure must be between 1 and 15 years";
      amountInput.max = 3000000;
      ageInput.min = 16; ageInput.max = 30;
      ageMsg.innerText = "Age must be between 16 and 30 years";
    } else if (type === 'Personal') {
      tenureInput.max = 5;
      tenureMsg.innerText = "Tenure must be between 1 and 5 years";
      amountInput.max = 1500000;
      ageInput.min = 21; ageInput.max = 60;
      ageMsg.innerText = "Age must be between 21 and 60 years";
    } else if (type === 'Business') {
      tenureInput.max = 10;
      tenureMsg.innerText = "Tenure must be between 1 and 10 years";
      amountInput.max = 10000000;
      ageInput.min = 25; ageInput.max = 65;
      ageMsg.innerText = "Age must be between 25 and 65 years";
    } else if (type === 'Agricultural') {
      tenureInput.max = 7;
      tenureMsg.innerText = "Tenure must be between 1 and 7 years";
      amountInput.max = 2000000;
      ageInput.min = 18; ageInput.max = 75;
      ageMsg.innerText = "Age must be between 18 and 75 years";
    }

    // Toggle specific Dynamic fields
    document.querySelectorAll('.dynamic-field').forEach(field => field.style.display = 'none');
    
    // Disable required attributes for inactive dynamic elements, enable active ones
    document.querySelectorAll('.dynamic-field input, .dynamic-field select').forEach(el => el.required = false);

    if (type === 'Home') {
      document.getElementById('field-property-area').style.display = 'block';
      document.getElementById('field-assets-value').style.display = 'block';
      document.getElementById('input-assets-value').required = true;
    } else if (type === 'Vehicle') {
      document.getElementById('field-assets-value').style.display = 'block';
      document.getElementById('input-assets-value').required = true;
    } else if (type === 'Education') {
      document.getElementById('field-admission-status').style.display = 'block';
      document.getElementById('field-academic-score').style.display = 'block';
      document.getElementById('field-coapplicant-income').style.display = 'block';
      
      document.getElementById('input-academic-score').required = true;
      document.getElementById('input-coapplicant-income').required = true;
    } else if (type === 'Business') {
      document.getElementById('field-business-age').style.display = 'block';
      document.getElementById('field-annual-turnover').style.display = 'block';
      document.getElementById('field-annual-profit').style.display = 'block';
      document.getElementById('field-tax-returns').style.display = 'block';
      document.getElementById('field-business-assets').style.display = 'block';

      document.getElementById('input-business-age').required = true;
      document.getElementById('input-annual-turnover').required = true;
      document.getElementById('input-annual-profit').required = true;
      document.getElementById('input-business-assets').required = true;
    } else if (type === 'Agricultural') {
      document.getElementById('field-land-size').style.display = 'block';
      document.getElementById('field-farmer-status').style.display = 'block';
      document.getElementById('field-crop-type').style.display = 'block';
      document.getElementById('field-agri-income').style.display = 'block';
      document.getElementById('field-agri-assets').style.display = 'block';

      document.getElementById('input-land-size').required = true;
      document.getElementById('input-agri-income').required = true;
    }

    // Set layout view active
    updateStepView();
    loanSelectorView.classList.remove('active');
    loanFormView.classList.add('active');
  }

  btnBackToSelector.addEventListener('click', () => {
    loanFormView.classList.remove('active');
    loanSelectorView.classList.add('active');
  });

  // Step Node Navigation
  function updateStepView() {
    // Show active step block
    document.querySelectorAll('.form-step-content').forEach(step => {
      step.classList.remove('active');
      if (parseInt(step.getAttribute('data-step')) === currentStep) {
        step.classList.add('active');
      }
    });

    // Update nodes active / complete
    wizardProgressNodes.forEach(node => {
      const stepIdx = parseInt(node.getAttribute('data-step'));
      node.className = 'wizard-step-node';
      if (stepIdx === currentStep) {
        node.classList.add('active');
      } else if (stepIdx < currentStep) {
        node.classList.add('complete');
      }
    });

    // Progress bar fill %
    const fillPercent = ((currentStep - 1) / (wizardProgressNodes.length - 1)) * 100;
    wizardProgressBarFill.style.width = `${fillPercent}%`;

    // Manage Prev/Next Footer Buttons
    if (currentStep === 1) {
      btnWizardPrev.style.display = 'none';
      btnWizardNext.style.display = 'inline-flex';
      btnWizardSubmit.style.display = 'none';
    } else if (currentStep === 3) {
      btnWizardPrev.style.display = 'inline-flex';
      btnWizardNext.style.display = 'none';
      btnWizardSubmit.style.display = 'inline-flex';
    } else {
      btnWizardPrev.style.display = 'inline-flex';
      btnWizardNext.style.display = 'inline-flex';
      btnWizardSubmit.style.display = 'none';
    }
  }

  // Validate form entries for current step
  function validateCurrentStep() {
    const activeStepElement = document.querySelector(`.form-step-content[data-step="${currentStep}"]`);
    const inputs = activeStepElement.querySelectorAll('input[required], select[required]');
    let isValid = true;

    inputs.forEach(input => {
      const formGroup = input.closest('.form-group');
      if (!input.checkValidity() || input.value.trim() === '') {
        formGroup.classList.add('invalid');
        isValid = false;
      } else {
        formGroup.classList.remove('invalid');
      }
    });

    return isValid;
  }

  btnWizardNext.addEventListener('click', () => {
    if (validateCurrentStep()) {
      currentStep++;
      updateStepView();
    }
  });

  btnWizardPrev.addEventListener('click', () => {
    currentStep--;
    updateStepView();
  });

  // ==========================================================================
  // AI MODEL EVALUATION WIRING (LOADER SCANNER)
  // ==========================================================================
  wizardForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;

    // Transition to loading view
    loanFormView.classList.remove('active');
    loanLoadingView.classList.add('active');

    // Run animation checkpoints sequentially
    runLoadingAnimationCheckpoints(() => {
      performEvaluation();
    });
  });

  function runLoadingAnimationCheckpoints(callback) {
    const checkpoints = [
      { id: 'chk-1', delay: 1000 },
      { id: 'chk-2', delay: 1800 },
      { id: 'chk-3', delay: 2600 },
      { id: 'chk-4', delay: 3400 }
    ];

    // Reset status classes
    checkpoints.forEach(chk => {
      const el = document.getElementById(chk.id);
      el.className = 'checkpoint pending';
      el.querySelector('i').className = 'fa-solid fa-circle-notch';
    });

    // Animate step 1 immediately
    setTimeout(() => {
      const el = document.getElementById('chk-1');
      el.className = 'checkpoint active';
      el.querySelector('i').className = 'fa-solid fa-circle-notch spinner-icon';
    }, 100);

    checkpoints.forEach((chk, index) => {
      // Complete current, launch next
      setTimeout(() => {
        const currentEl = document.getElementById(chk.id);
        currentEl.className = 'checkpoint success';
        currentEl.querySelector('i').className = 'fa-solid fa-circle-check';

        if (index < checkpoints.length - 1) {
          const nextEl = document.getElementById(checkpoints[index + 1].id);
          nextEl.className = 'checkpoint active';
          nextEl.querySelector('i').className = 'fa-solid fa-circle-notch spinner-icon';
        }
      }, chk.delay);
    });

    // Run completion callback
    setTimeout(() => {
      callback();
    }, 4200);
  }

  // Compile inputs and execute evaluation
  function performEvaluation() {
    // 1. Gather all inputs from UI
    const formData = {
      name: document.getElementById('input-name').value,
      age: parseInt(document.getElementById('input-age').value) || 0,
      gender: document.getElementById('input-gender').value,
      maritalStatus: document.getElementById('input-marital').value,
      education: document.getElementById('input-education').value,
      dependents: parseInt(document.getElementById('input-dependents').value) || 0,
      employmentType: document.getElementById('input-employment').value,
      monthlyIncome: parseFloat(document.getElementById('input-income').value) || 0,
      creditScore: parseInt(document.getElementById('input-credit-score').value) || 300,
      creditHistory: document.getElementById('input-credit-history').value,
      existingEMI: parseFloat(document.getElementById('input-existing-emi').value) || 0,
      bankBalance: parseFloat(document.getElementById('input-bank-balance').value) || 0,
      loanType: selectedLoanType,
      loanAmount: parseFloat(document.getElementById('input-loan-amount').value) || 0,
      loanTenure: parseFloat(document.getElementById('input-loan-tenure').value) || 5,
      // Dynamic details
      propertyArea: document.getElementById('input-property-area').value,
      assetsValue: parseFloat(document.getElementById('input-assets-value').value) || 
                   parseFloat(document.getElementById('input-business-assets').value) ||
                   parseFloat(document.getElementById('input-agri-assets').value) || 0,
      admissionStatus: document.getElementById('input-admission-status').value,
      academicScore: parseFloat(document.getElementById('input-academic-score').value) || 0,
      coapplicantIncome: parseFloat(document.getElementById('input-coapplicant-income').value) || 0,
      businessAge: parseFloat(document.getElementById('input-business-age').value) || 0,
      annualTurnover: parseFloat(document.getElementById('input-annual-turnover').value) || 0,
      annualProfit: parseFloat(document.getElementById('input-annual-profit').value) || 0,
      taxReturnsFiled: document.getElementById('input-tax-returns').value,
      landSize: parseFloat(document.getElementById('input-land-size').value) || 0,
      farmerStatus: document.getElementById('input-farmer-status').value,
      cropType: document.getElementById('input-crop-type').value,
      annualAgriIncome: parseFloat(document.getElementById('input-agri-income').value) || 0
    };

    // Calculate annual income helper
    formData.annualIncome = formData.monthlyIncome * 12 || formData.annualProfit || formData.annualAgriIncome;

    // 2. Perform Inference
    // If user has overridden weights in sandbox, temporarily apply them
    const originalWeights = {};
    const model = window.LoanPredictor.models[selectedLoanType];
    
    if (activeWeightsOverride && model) {
      model.features.forEach((feat, idx) => {
        originalWeights[feat] = model.weights[idx];
        if (activeWeightsOverride[feat] !== undefined) {
          model.weights[idx] = activeWeightsOverride[feat];
        }
      });
    }

    const result = window.LoanPredictor.evaluate(formData);

    // Restore weights if they were overridden
    if (activeWeightsOverride && model) {
      model.features.forEach((feat, idx) => {
        model.weights[idx] = originalWeights[feat];
      });
    }

    // 3. Render Results UI
    renderEvaluationResults(formData, result);
    
    // 4. Save to LocalStorage History
    saveToHistory(formData, result);

    // Transition to Results screen
    loanLoadingView.classList.remove('active');
    loanResultsView.classList.add('active');
  }

  function renderEvaluationResults(inputs, results) {
    // Decision card themes
    resultsCardContainer.className = 'result-status-card';
    if (results.approved) {
      resultsCardContainer.classList.add('approved');
      resultsStatusIconBox.className = 'status-glow-icon';
      resultsStatusIcon.className = 'fa-solid fa-check';
      resultsDecisionText.innerText = 'Approved';
      resultsNameText.innerText = `Congratulations ${inputs.name}, your application meets underwriting criteria.`;
      
      // Recommendation
      resultsRecRecommendationText.innerText = `Based on your AI probability score of ${results.probability}%, you represent a low credit default risk. AuraLoan recommends locking in this rate today.`;
    } else {
      resultsCardContainer.classList.add('rejected');
      resultsStatusIconBox.className = 'status-glow-icon';
      resultsStatusIcon.className = 'fa-solid fa-xmark';
      resultsDecisionText.innerText = 'Declined';
      resultsNameText.innerText = `Sorry ${inputs.name}, your application was rejected based on risk parameters.`;
      
      // Recommendation
      let tip = "Consider adding a co-applicant with an established credit history to increase approval rates.";
      if (inputs.creditScore < 600) {
        tip = "Try consolidating existing liabilities and tracking credit payments for 6 months to improve your credit score.";
      } else if (results.maxEligibleLoan > 0) {
        tip = `Apply for a lower principal amount (e.g. within your limit of ₹${results.maxEligibleLoan.toLocaleString()}) to improve outcomes.`;
      }
      resultsRecRecommendationText.innerText = tip;
    }

    // Confidence Gauge Animation
    const circle = document.getElementById('probability-progress-circle');
    const radius = circle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    
    const offset = circumference - (results.probability / 100) * circumference;
    
    // Set circle stroke color dynamically based on approval
    if (results.approved) {
      circle.style.stroke = 'var(--emerald-500)';
    } else {
      circle.style.stroke = 'var(--rose-500)';
    }
    
    setTimeout(() => {
      circle.style.strokeDashoffset = offset;
    }, 100);

    document.getElementById('probability-pct-text').innerText = `${results.probability}%`;

    // Render Critical Factor Feedback Box below the gauge
    const feedbackBox = document.getElementById('results-feedback-box');
    const feedbackTitle = document.getElementById('results-feedback-title');
    const feedbackText = document.getElementById('results-feedback-text');
    const feedbackIcon = document.getElementById('results-feedback-icon');

    if (results.criticalFactor) {
      feedbackBox.style.display = 'flex';
      feedbackText.innerText = results.criticalFactor;
      
      if (results.criticalIsNegative) {
        feedbackBox.className = 'eligibility-feedback-box negative';
        feedbackTitle.innerText = 'Primary Drag Factor';
        feedbackIcon.className = 'fa-solid fa-triangle-exclamation';
      } else {
        feedbackBox.className = 'eligibility-feedback-box positive';
        feedbackTitle.innerText = 'Primary Helper Factor';
        feedbackIcon.className = 'fa-solid fa-circle-check';
      }
    } else {
      feedbackBox.style.display = 'none';
    }

    // Details Grid Metrics
    metricRequestedAmount.innerText = `₹${inputs.loanAmount.toLocaleString()}`;
    metricMaxEligible.innerText = results.maxEligibleLoan > 0 ? `₹${results.maxEligibleLoan.toLocaleString()}` : '₹0';
    metricEstimatedEMI.innerText = results.estimatedEMI > 0 ? `₹${results.estimatedEMI.toLocaleString()}/mo` : '₹0';
    
    const baseRate = window.LoanPredictor.config.interestRates[inputs.loanType] || 9.0;
    metricInterestRate.innerText = `${baseRate}% p.a.`;

    // Clear and build Reasons bullet lists
    resultsReasonsList.innerHTML = '';
    results.reasons.forEach(reason => {
      const li = document.createElement('li');
      
      // Icon mapping based on reason context
      let icon = 'fa-circle-info reasons-neutral';
      if (results.approved) {
        icon = 'fa-circle-check reasons-positive';
        if (reason.toLowerCase().includes('risk') || reason.toLowerCase().includes('low') || reason.toLowerCase().includes('limits')) {
          icon = 'fa-triangle-exclamation reasons-neutral';
        }
      } else {
        icon = 'fa-circle-xmark reasons-negative';
      }

      li.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${reason}</span>`;
      resultsReasonsList.appendChild(li);
    });

    // Populate interactive EMI calculator default values
    calcSliderAmount.value = inputs.loanAmount;
    calcSliderAmount.max = Math.max(inputs.loanAmount * 2, results.maxEligibleLoan * 1.5, 100000);
    calcSliderTenure.value = inputs.loanTenure;
    calcSliderRate.value = baseRate;
    
    updateEMIFields();
  }

  // Bind EMI Interactive Sliders
  function calculateEMI(amount, rate, years) {
    const monthlyRate = rate / 12 / 100;
    const months = years * 12;
    if (monthlyRate === 0) return amount / months;
    return (amount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
  }

  function updateEMIFields() {
    const amount = parseFloat(calcSliderAmount.value);
    const tenure = parseFloat(calcSliderTenure.value);
    const rate = parseFloat(calcSliderRate.value);

    calcValAmount.innerText = `₹${amount.toLocaleString()}`;
    calcValTenure.innerText = `${tenure} Years`;
    calcValRate.innerText = `${rate.toFixed(1)}%`;

    const emi = calculateEMI(amount, rate, tenure);
    calcRecomputedEMI.innerText = isNaN(emi) || !isFinite(emi) ? '₹0 / mo' : `₹${Math.round(emi).toLocaleString()} / mo`;
  }

  calcSliderAmount.addEventListener('input', updateEMIFields);
  calcSliderTenure.addEventListener('input', updateEMIFields);
  calcSliderRate.addEventListener('input', updateEMIFields);

  // New Application button
  document.getElementById('btn-results-new').addEventListener('click', () => {
    loanResultsView.classList.remove('active');
    loanSelectorView.classList.add('active');
  });

  document.getElementById('btn-results-history-go').addEventListener('click', () => {
    loanResultsView.classList.remove('active');
    switchView(historySection, navHistory);
  });

  // ==========================================================================
  // APPLICATION LOG / PERSISTENCE (localStorage)
  // ==========================================================================
  function saveToHistory(inputs, results) {
    const record = {
      id: 'APP-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      timestamp: new Date().toISOString(),
      name: inputs.name,
      loanType: inputs.loanType,
      requestedAmount: inputs.loanAmount,
      creditScore: inputs.creditScore,
      monthlyIncome: inputs.monthlyIncome,
      existingEMI: inputs.existingEMI,
      tenure: inputs.loanTenure,
      decision: results.approved ? 'Approved' : 'Rejected',
      probability: results.probability,
      maxEligible: results.maxEligibleLoan,
      emi: results.estimatedEMI,
      reasons: results.reasons,
      rawInputs: inputs // Save full dataset details for modal printing
    };

    const history = JSON.parse(localStorage.getItem('loan_history') || '[]');
    history.unshift(record);
    localStorage.setItem('loan_history', JSON.stringify(history));
  }

  function loadHistoryTable() {
    const history = JSON.parse(localStorage.getItem('loan_history') || '[]');
    const searchVal = historySearchInput.value.toLowerCase().trim();
    const typeFilter = historyFilterType.value;
    const statusFilter = historyFilterStatus.value;

    historyTableBody.innerHTML = '';
    
    // Filter history records
    const filtered = history.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchVal);
      const matchesType = typeFilter === 'ALL' || item.loanType === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || item.decision === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });

    if (filtered.length === 0) {
      historyEmptyState.style.display = 'flex';
      return;
    }
    
    historyEmptyState.style.display = 'none';

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      const formattedDate = new Date(item.timestamp).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const dti = Math.round(((item.existingEMI + item.emi) / (item.monthlyIncome || 1)) * 100);

      tr.innerHTML = `
        <td>${formattedDate}</td>
        <td><strong>${item.name}</strong></td>
        <td>${item.loanType}</td>
        <td>₹${item.requestedAmount.toLocaleString()}</td>
        <td>${item.creditScore}</td>
        <td>${dti}%</td>
        <td>
          <span class="pill-status ${item.decision.toLowerCase()}">
            <i class="fa-solid ${item.decision === 'Approved' ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
            ${item.decision}
          </span>
        </td>
        <td>
          <button class="btn btn-sm btn-outline-secondary btn-view-log-details" data-id="${item.id}">
            <i class="fa-solid fa-eye"></i> View
          </button>
        </td>
      `;
      historyTableBody.appendChild(tr);
    });

    // Bind eye icons to Details Modal
    document.querySelectorAll('.btn-view-log-details').forEach(btn => {
      btn.addEventListener('click', () => {
        const itemId = btn.getAttribute('data-id');
        openHistoryDetailsModal(itemId);
      });
    });
  }

  // Clear log history
  btnClearHistory.addEventListener('click', () => {
    if (confirm('Are you sure you want to delete all applications from underwriting history logs?')) {
      localStorage.setItem('loan_history', '[]');
      loadHistoryTable();
    }
  });

  // Search & Filter event bindings
  historySearchInput.addEventListener('input', loadHistoryTable);
  historyFilterType.addEventListener('change', loadHistoryTable);
  historyFilterStatus.addEventListener('change', loadHistoryTable);

  // ==========================================================================
  // UNDERWRITING DETAILS MODAL DIALOG
  // ==========================================================================
  const modalBackdrop = document.getElementById('details-modal');
  const modalContentArea = document.getElementById('modal-content-area');
  
  function openHistoryDetailsModal(id) {
    const history = JSON.parse(localStorage.getItem('loan_history') || '[]');
    const record = history.find(item => item.id === id);
    if (!record) return;

    const formattedDate = new Date(record.timestamp).toLocaleString();
    const dtiVal = Math.round(((record.existingEMI + record.emi) / (record.monthlyIncome || 1)) * 100);

    // Build dynamic markup based on dynamic fields
    let specificFieldsMarkup = '';
    const raw = record.rawInputs;

    if (record.loanType === 'Home') {
      specificFieldsMarkup = `
        <div class="detail-modal-group">
          <span class="lbl">Property Area</span>
          <span class="val">${raw.propertyArea || 'Urban'}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Property Appraisal Value</span>
          <span class="val">₹${(raw.assetsValue || 0).toLocaleString()}</span>
        </div>
      `;
    } else if (record.loanType === 'Vehicle') {
      specificFieldsMarkup = `
        <div class="detail-modal-group">
          <span class="lbl">Vehicle Collateral Value</span>
          <span class="val">₹${(raw.assetsValue || 0).toLocaleString()}</span>
        </div>
      `;
    } else if (record.loanType === 'Education') {
      specificFieldsMarkup = `
        <div class="detail-modal-group">
          <span class="lbl">Admission Status</span>
          <span class="val">${raw.admissionStatus || 'Confirmed'}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Co-applicant/Parent Income</span>
          <span class="val">₹${(raw.coapplicantIncome || 0).toLocaleString()}/mo</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Academic Score</span>
          <span class="val">${raw.academicScore || 0}%</span>
        </div>
      `;
    } else if (record.loanType === 'Business') {
      specificFieldsMarkup = `
        <div class="detail-modal-group">
          <span class="lbl">Business operational Age</span>
          <span class="val">${raw.businessAge || 0} Years</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Annual Turnover</span>
          <span class="val">₹${(raw.annualTurnover || 0).toLocaleString()}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Annual Profit Margin</span>
          <span class="val">₹${(raw.annualProfit || 0).toLocaleString()}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">ITR Returns Filed</span>
          <span class="val">${raw.taxReturnsFiled || 'Yes'}</span>
        </div>
      `;
    } else if (record.loanType === 'Agricultural') {
      specificFieldsMarkup = `
        <div class="detail-modal-group">
          <span class="lbl">Cultivable Land Size</span>
          <span class="val">${raw.landSize || 0} Acres</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Farmer Status</span>
          <span class="val">${raw.farmerStatus || 'Owner'}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Primary Crop</span>
          <span class="val">${raw.cropType || 'Food Crop'}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Annual Agri Revenue</span>
          <span class="val">₹${(raw.annualAgriIncome || 0).toLocaleString()}</span>
        </div>
      `;
    }

    modalContentArea.innerHTML = `
      <div class="detail-modal-grid">
        <div class="detail-modal-group">
          <span class="lbl">Application ID</span>
          <span class="val">${record.id}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Submission Time</span>
          <span class="val">${formattedDate}</span>
        </div>

        <div class="modal-section-divider">Applicant Information</div>
        
        <div class="detail-modal-group">
          <span class="lbl">Name</span>
          <span class="val">${record.name}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Age / Gender</span>
          <span class="val">${raw.age} yrs / ${raw.gender}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Marital / Dependents</span>
          <span class="val">${raw.maritalStatus} / ${raw.dependents}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Education</span>
          <span class="val">${raw.education}</span>
        </div>

        <div class="modal-section-divider">Financial Profile</div>
        
        <div class="detail-modal-group">
          <span class="lbl">Employment Status</span>
          <span class="val">${raw.employmentType}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Monthly Base Income</span>
          <span class="val">₹${(raw.monthlyIncome || 0).toLocaleString()}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Credit Score</span>
          <span class="val">${record.creditScore}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Credit Repayment Track</span>
          <span class="val">${raw.creditHistory}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Existing Obligations (EMI)</span>
          <span class="val">₹${(raw.existingEMI || 0).toLocaleString()}/mo</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Debt-to-Income (DTI)</span>
          <span class="val">${dtiVal}%</span>
        </div>

        <div class="modal-section-divider">Loan details</div>
        
        <div class="detail-modal-group">
          <span class="lbl">Product Category</span>
          <span class="val">${record.loanType} Loan</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Requested Principal</span>
          <span class="val">₹${record.requestedAmount.toLocaleString()}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Requested Tenure</span>
          <span class="val">${record.tenure} Years</span>
        </div>
        
        ${specificFieldsMarkup}

        <div class="modal-section-divider">AI Underwriter Decision Outcomes</div>

        <div class="detail-modal-group">
          <span class="lbl">Underwriter Outcome</span>
          <span class="val ${record.decision === 'Approved' ? 'color-emerald' : 'color-rose'}">${record.decision}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Approval Probability</span>
          <span class="val">${record.probability}%</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Max Eligible leverage limit</span>
          <span class="val">₹${(record.maxEligible || 0).toLocaleString()}</span>
        </div>
        <div class="detail-modal-group">
          <span class="lbl">Underwritten Estimated EMI</span>
          <span class="val">₹${(record.emi || 0).toLocaleString()}/mo</span>
        </div>

        <div class="modal-section-divider" style="grid-column: span 2;">Attributions & Reasoning</div>
        <div style="grid-column: span 2; font-size: 0.85rem; line-height:1.5;">
          <ul style="padding-left: 1.25rem;">
            ${record.reasons.map(r => `<li style="margin-bottom:0.25rem;">${r}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;

    modalBackdrop.classList.add('active');
  }

  // Modal Closures
  document.getElementById('btn-modal-close').addEventListener('click', () => modalBackdrop.classList.remove('active'));
  document.getElementById('btn-modal-confirm').addEventListener('click', () => modalBackdrop.classList.remove('active'));
  
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) {
      modalBackdrop.classList.remove('active');
    }
  });

  // Print function in Modal
  document.getElementById('btn-modal-print').addEventListener('click', () => {
    const printContent = modalContentArea.innerHTML;
    const originalBody = document.body.innerHTML;
    
    // Simple popup window for printing
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>AuraLoan Underwriting Report</title>
          <style>
            body { font-family: sans-serif; color: #1e293b; padding: 40px; }
            .detail-modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            .detail-modal-group { display: flex; flex-direction: column; }
            .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; }
            .val { font-size: 14px; font-weight: bold; margin-top: 2px; }
            .modal-section-divider { grid-column: span 2; border-bottom: 2px solid #6366f1; padding-bottom: 5px; font-size: 12px; font-weight: bold; color: #6366f1; text-transform: uppercase; margin-top: 20px; }
            .color-emerald { color: #10b981; }
            .color-rose { color: #f43f5e; }
          </style>
        </head>
        <body>
          <h1 style="border-bottom: 4px solid #1e293b; padding-bottom: 10px; margin-bottom: 20px;">AURA LOAN UNDERWRITING ANALYSIS</h1>
          ${printContent}
          <script>window.print(); window.close();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  });

  // ==========================================================================
  // MODEL SANDBOX INTERACTION & TRAINING
  // ==========================================================================
  
  // Binding values to numeric inputs
  sandboxEpochsSlider.addEventListener('input', () => valEpochs.innerText = sandboxEpochsSlider.value);
  sandboxLrSlider.addEventListener('input', () => valLr.innerText = sandboxLrSlider.value);
  sandboxSizeSlider.addEventListener('input', () => valSize.innerText = sandboxSizeSlider.value);

  // Train action in sandbox
  btnSandboxTrain.addEventListener('click', trainModelInSandbox);

  async function trainModelInSandbox() {
    const type = sandboxLoanTypeSelect.value;
    const epochs = parseInt(sandboxEpochsSlider.value);
    const lr = parseFloat(sandboxLrSlider.value);
    const count = parseInt(sandboxSizeSlider.value);

    // Setup visual interface
    btnSandboxTrain.disabled = true;
    trainingMetricsPanel.style.display = 'block';
    
    // Generate data
    const rawData = window.LoanDataGenerator.generateData(type, count);
    const X = [];
    const Y = [];
    
    rawData.forEach(item => {
      X.push(window.LoanPredictor.normalizeFeatures(item, type));
      Y.push(item.approved);
    });

    const model = new window.LogisticRegression(type, window.LoanFeatures[type]);
    window.LoanPredictor.models[type] = model;

    // Build Chart datasets empty
    const lossData = [];
    const accData = [];
    const labels = [];
    
    if (trainingChartInstance) {
      trainingChartInstance.destroy();
    }
    
    const ctx = document.getElementById('trainingChart').getContext('2d');
    trainingChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          { label: 'Loss', data: lossData, borderColor: '#f43f5e', backgroundColor: 'rgba(244, 63, 94, 0.1)', yAxisID: 'yLoss', borderWidth: 2, pointRadius: 0 },
          { label: 'Accuracy', data: accData, borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', yAxisID: 'yAcc', borderWidth: 2, pointRadius: 0 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#94a3b8', maxTicksLimit: 10 } },
          yLoss: { position: 'left', grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#f43f5e' }, title: { display: true, text: 'Loss', color: '#f43f5e' } },
          yAcc: { position: 'right', grid: { display: false }, ticks: { color: '#10b981' }, title: { display: true, text: 'Accuracy', color: '#10b981' }, min: 0, max: 1 }
        },
        plugins: { legend: { labels: { color: '#f8fafc' } } }
      }
    });

    // Run animation training (running 5 epochs per animation frame)
    let currentEpoch = 0;
    const batchSize = Math.max(1, Math.round(epochs / 40)); // speed steps

    function step() {
      if (currentEpoch < epochs) {
        const iterations = Math.min(batchSize, epochs - currentEpoch);
        
        let lastLoss = 0;
        let lastAcc = 0;

        model.train(X, Y, iterations, lr, (epoch, loss, acc) => {
          lastLoss = loss;
          lastAcc = acc;
        });

        currentEpoch += iterations;

        // Push values to chart
        labels.push(currentEpoch);
        lossData.push(lastLoss);
        accData.push(lastAcc);
        
        // Update labels
        metricTrainEpochs.innerText = `${currentEpoch}/${epochs}`;
        metricTrainLoss.innerText = lastLoss.toFixed(4);
        metricTrainAccuracy.innerText = `${(lastAcc * 100).toFixed(1)}%`;
        trainingProgressFill.style.width = `${(currentEpoch / epochs) * 100}%`;
        
        trainingChartInstance.update('none'); // silent update

        requestAnimationFrame(step);
      } else {
        // Training completes
        btnSandboxTrain.disabled = false;
        
        // Update status dots
        sidebarStatusDot.className = "status-dot bg-emerald";
        sidebarStatusText.innerText = "Model: Trained";
        sidebarTrainBtn.innerHTML = `<i class="fa-solid fa-check"></i> Trained`;
        sidebarTrainBtn.disabled = true;

        sandboxModelBadge.className = "sandbox-model-badge badge-green";
        sandboxModelBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i> Model: Trained`;

        // Update features and explorer datasets
        updateWeightsChart();
        updateExplorerTable();
      }
    }

    requestAnimationFrame(step);
  }

  // Feature Weights Bar Chart
  function updateWeightsChart() {
    const type = sandboxLoanTypeSelect.value;
    const model = window.LoanPredictor.models[type];
    
    if (!model || !model.isTrained) {
      if (weightsChartInstance) weightsChartInstance.destroy();
      manualWeightsList.innerHTML = `<p class="no-data-msg">Train the model first to fetch features and weights.</p>`;
      btnResetWeights.style.display = 'none';
      return;
    }

    const features = model.features;
    const weights = model.weights;

    // Render bar chart
    if (weightsChartInstance) weightsChartInstance.destroy();

    const ctx = document.getElementById('weightsChart').getContext('2d');
    weightsChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: features.map(f => f.replace(/([A-Z])/g, ' $1').trim()), // camelCase to Normal spacing
        datasets: [{
          label: 'Feature Weight Coeff',
          data: weights,
          backgroundColor: weights.map(w => w >= 0 ? 'rgba(16, 185, 129, 0.65)' : 'rgba(244, 63, 94, 0.65)'),
          borderColor: weights.map(w => w >= 0 ? '#10b981' : '#f43f5e'),
          borderWidth: 1.5
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#f8fafc' } },
          y: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        },
        plugins: { legend: { display: false } }
      }
    });

    // Populate Manual Weight Adjustment Sliders
    manualWeightsList.innerHTML = '';
    btnResetWeights.style.display = 'block';

    features.forEach((feat, idx) => {
      const weightVal = weights[idx];
      const div = document.createElement('div');
      div.className = 'manual-weight-slider-group';
      
      const labelText = feat.replace(/([A-Z])/g, ' $1').trim();
      
      div.innerHTML = `
        <div class="weight-header">
          <span class="weight-lbl">${labelText}</span>
          <span class="weight-value" id="weight-override-val-${feat}">${weightVal.toFixed(3)}</span>
        </div>
        <input type="range" class="weight-range-slider" data-feat="${feat}" data-idx="${idx}" min="-2" max="2" step="0.05" value="${weightVal}">
      `;
      manualWeightsList.appendChild(div);
    });

    // Bind slider input events
    activeWeightsOverride = {};
    document.querySelectorAll('.weight-range-slider').forEach(slider => {
      const feat = slider.getAttribute('data-feat');
      activeWeightsOverride[feat] = parseFloat(slider.value);
      
      slider.addEventListener('input', () => {
        const val = parseFloat(slider.value);
        document.getElementById(`weight-override-val-${feat}`).innerText = val.toFixed(3);
        activeWeightsOverride[feat] = val;
        
        // Dynamically update weights chart colors/heights
        const idx = parseInt(slider.getAttribute('data-idx'));
        weightsChartInstance.data.datasets[0].data[idx] = val;
        weightsChartInstance.data.datasets[0].backgroundColor[idx] = val >= 0 ? 'rgba(16, 185, 129, 0.65)' : 'rgba(244, 63, 94, 0.65)';
        weightsChartInstance.data.datasets[0].borderColor[idx] = val >= 0 ? '#10b981' : '#f43f5e';
        weightsChartInstance.update('none');
      });
    });
  }

  // Reset Weights manually overridden
  btnResetWeights.addEventListener('click', () => {
    activeWeightsOverride = null;
    updateWeightsChart();
  });

  sandboxLoanTypeSelect.addEventListener('change', () => {
    updateWeightsChart();
    updateExplorerTable();
  });

  // Table Explorer of Synthetic Datasets
  function updateExplorerTable() {
    const type = sandboxLoanTypeSelect.value;
    const generatorData = window.LoanDataGenerator.generateData(type, 10); // show 10 samples
    const features = window.LoanFeatures[type];
    const table = document.getElementById('sandbox-data-table');
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');

    thead.innerHTML = '';
    tbody.innerHTML = '';

    if (generatorData.length === 0) return;

    // Headers
    const headers = ['Applicant', ...features, 'ML Decision'];
    const trHead = document.createElement('tr');
    headers.forEach(h => {
      const th = document.createElement('th');
      th.innerText = h.replace(/([A-Z])/g, ' $1').trim();
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    // Rows
    generatorData.forEach((row, i) => {
      const tr = document.createElement('tr');
      
      // Name
      const tdName = document.createElement('td');
      tdName.innerHTML = `<strong>${row.name}</strong>`;
      tr.appendChild(tdName);

      // Dynamically display matching fields
      features.forEach(feat => {
        const td = document.createElement('td');
        let val = row[feat];
        
        // Handle calculated complex attributes in data table
        if (feat === 'debtToIncome') {
          const inc = row.monthlyIncome || row.coapplicantIncome || 1;
          const totalEMI = row.existingEMI + (row.loanAmount * 0.008); // simple estimation
          val = `${Math.round((totalEMI / inc) * 100)}%`;
        } else if (feat === 'debtToProfit') {
          const totalEMI = row.existingEMI + (row.loanAmount * 0.008);
          val = `${Math.round(((totalEMI * 12) / (row.annualProfit || 1)) * 100)}%`;
        } else if (feat === 'assetCoverage') {
          val = ((row.assetsValue + row.bankBalance) / row.loanAmount).toFixed(2);
        } else if (typeof val === 'number') {
          if (feat.toLowerCase().includes('income') || feat.toLowerCase().includes('balance') || feat.toLowerCase().includes('turnover') || feat.toLowerCase().includes('profit') || feat.toLowerCase().includes('assets')) {
            val = '₹' + val.toLocaleString();
          }
        }
        
        td.innerText = val !== undefined ? val : 'N/A';
        tr.appendChild(td);
      });

      // Approved Status badge
      const tdStatus = document.createElement('td');
      const text = row.approved === 1 ? 'Approved' : 'Rejected';
      tdStatus.innerHTML = `
        <span class="pill-status ${text.toLowerCase()}">
          <i class="fa-solid ${row.approved === 1 ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
          ${text}
        </span>
      `;
      tr.appendChild(tdStatus);
      tbody.appendChild(tr);
    });
  }

  btnRefreshExplorer.addEventListener('click', updateExplorerTable);

  // ==========================================================================
  // ADMIN DASHBOARD SETTINGS & ANALYTICS
  // ==========================================================================
  
  // Binding admin configs sliders labels
  adminMinCredit.addEventListener('input', () => valAdminMinCredit.innerText = adminMinCredit.value);
  adminMaxDti.addEventListener('input', () => valAdminMaxDti.innerText = `${adminMaxDti.value}%`);
  adminMinBizAge.addEventListener('input', () => valAdminMinBizAge.innerText = `${adminMinBizAge.value} Years`);

  adminConfigForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Save configurations
    const updatedConfig = {
      minCreditScore: parseInt(adminMinCredit.value),
      maxDTIRatio: parseFloat(adminMaxDti.value) / 100,
      minBusinessAge: parseInt(adminMinBizAge.value),
      interestRates: {
        Home: parseFloat(document.getElementById('rate-home').value),
        Vehicle: parseFloat(document.getElementById('rate-vehicle').value),
        Education: parseFloat(document.getElementById('rate-education').value),
        Personal: parseFloat(document.getElementById('rate-personal').value),
        Business: parseFloat(document.getElementById('rate-business').value),
        Agricultural: parseFloat(document.getElementById('rate-agricultural').value)
      }
    };

    window.LoanPredictor.config = updatedConfig;
    window.LoanPredictor.save(updatedConfig);
    
    alert('Global Eligibility Rules and Interest Rates updated successfully!');
  });

  function updateAdminDashboard() {
    const history = JSON.parse(localStorage.getItem('loan_history') || '[]');
    
    const totalApps = history.length;
    const approvedApps = history.filter(item => item.decision === 'Approved').length;
    
    // Accummulate averages
    let totalCredit = 0;
    let totalDti = 0;
    
    history.forEach(item => {
      totalCredit += item.creditScore;
      const dtiVal = ((item.existingEMI + item.emi) / (item.monthlyIncome || 1)) * 100;
      totalDti += dtiVal;
    });

    const approvalRate = totalApps > 0 ? Math.round((approvedApps / totalApps) * 100) : 0;
    const avgCredit = totalApps > 0 ? Math.round(totalCredit / totalApps) : 0;
    const avgDti = totalApps > 0 ? Math.round(totalDti / totalApps) : 0;

    // Set text values
    document.getElementById('admin-stat-total').innerText = totalApps;
    document.getElementById('admin-stat-rate').innerText = `${approvalRate}%`;
    document.getElementById('admin-stat-rate-sub').innerText = `${approvedApps} Approved`;
    document.getElementById('admin-stat-credit').innerText = avgCredit;
    document.getElementById('admin-stat-dti').innerText = `${avgDti}%`;

    // Render Doughnut application type distribution chart
    const distribution = { Home: 0, Vehicle: 0, Education: 0, Personal: 0, Business: 0, Agricultural: 0 };
    history.forEach(item => {
      if (distribution[item.loanType] !== undefined) {
        distribution[item.loanType]++;
      }
    });

    if (categoriesChartInstance) categoriesChartInstance.destroy();

    const ctx = document.getElementById('adminCategoriesChart').getContext('2d');
    categoriesChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(distribution),
        datasets: [{
          data: Object.values(distribution),
          backgroundColor: ['#818cf8', '#fbbf24', '#34d399', '#f472b6', '#22d3ee', '#a3e635'],
          borderWidth: 2,
          borderColor: '#0b1120'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { color: '#f8fafc', font: { family: 'Outfit' } } }
        }
      }
    });
  }

  // Sync admin sliders on startup
  syncAdminInputs();

  // Kickstart models training
  autoTrainOnLoad();

});
