/**
 * AI Model and Heuristics Engine
 * Implements client-side Logistic Regression and Hybrid Eligibility Rules.
 */

// Feature configurations for normalization
const FeatureConfigs = {
  creditScore: { min: 300, max: 900 },
  monthlyIncome: { min: 0, max: 200000 },
  annualIncome: { min: 0, max: 2400000 },
  existingEMI: { min: 0, max: 80000 },
  loanAmount: { min: 0, max: 10000000 },
  loanTenure: { min: 1, max: 30 },
  age: { min: 18, max: 75 },
  coapplicantIncome: { min: 0, max: 150000 },
  dependents: { min: 0, max: 6 },
  bankBalance: { min: 0, max: 1000000 },
  assetsValue: { min: 0, max: 15000000 },
  debtToIncome: { min: 0, max: 1.5 },
  assetCoverage: { min: 0, max: 3 },
  academicScore: { min: 50, max: 100 },
  businessAge: { min: 0, max: 15 },
  annualTurnover: { min: 0, max: 25000000 },
  annualProfit: { min: 0, max: 5000000 },
  debtToProfit: { min: 0, max: 1.5 },
  landSize: { min: 0, max: 50 },
  annualAgriIncome: { min: 0, max: 2000000 }
};

// Features list for each loan type
const LoanFeatures = {
  Home: ['creditScore', 'monthlyIncome', 'debtToIncome', 'age', 'employmentType', 'assetCoverage', 'creditHistory'],
  Vehicle: ['creditScore', 'monthlyIncome', 'debtToIncome', 'age', 'creditHistory'],
  Education: ['creditScore', 'coapplicantIncome', 'debtToIncome', 'academicScore', 'admissionStatus'],
  Personal: ['creditScore', 'monthlyIncome', 'debtToIncome', 'age', 'employmentType', 'creditHistory'],
  Business: ['creditScore', 'annualTurnover', 'businessAge', 'debtToProfit', 'taxReturnsFiled', 'creditHistory'],
  Agricultural: ['creditScore', 'landSize', 'annualAgriIncome', 'debtToIncome', 'farmerStatus', 'creditHistory']
};

class LogisticRegression {
  constructor(loanType, features) {
    this.loanType = loanType;
    this.features = features;
    this.weights = new Array(features.length).fill(0).map(() => Math.random() * 0.1 - 0.05);
    this.bias = 0.0;
    this.isTrained = false;
  }

  sigmoid(z) {
    return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, z)))); // clamp z to avoid overflow
  }

  forward(x) {
    let z = this.bias;
    for (let i = 0; i < x.length; i++) {
      z += x[i] * this.weights[i];
    }
    return this.sigmoid(z);
  }

  train(X, Y, epochs = 200, lr = 0.2, onEpoch) {
    const m = X.length;
    const losses = [];
    const accuracies = [];

    for (let epoch = 0; epoch < epochs; epoch++) {
      let dw = new Array(this.weights.length).fill(0);
      let db = 0;
      let totalLoss = 0;
      let correct = 0;

      for (let i = 0; i < m; i++) {
        const x = X[i];
        const y = Y[i];
        const prob = this.forward(x);

        // Binary Cross-Entropy Loss
        totalLoss += -(y * Math.log(Math.max(prob, 1e-15)) + (1 - y) * Math.log(Math.max(1 - prob, 1e-15)));

        const diff = prob - y;
        for (let j = 0; j < this.weights.length; j++) {
          dw[j] += diff * x[j];
        }
        db += diff;

        const pred = prob >= 0.5 ? 1 : 0;
        if (pred === y) correct++;
      }

      // Update parameters using gradient descent
      for (let j = 0; j < this.weights.length; j++) {
        this.weights[j] -= (lr * dw[j]) / m;
      }
      this.bias -= (lr * db) / m;

      const avgLoss = totalLoss / m;
      const accuracy = correct / m;

      losses.push(avgLoss);
      accuracies.push(accuracy);

      if (onEpoch) {
        onEpoch(epoch + 1, avgLoss, accuracy);
      }
    }

    this.isTrained = true;
    return { losses, accuracies };
  }

  predict(x) {
    return this.forward(x);
  }
}

// Global System Configuration (can be modified in Admin dashboard and stored in localStorage)
const DefaultConfig = {
  minCreditScore: 580,
  maxDTIRatio: 0.55,
  minBusinessAge: 2,
  interestRates: {
    Home: 8.5,
    Vehicle: 10.5,
    Education: 9.0,
    Personal: 13.5,
    Business: 12.0,
    Agricultural: 6.5
  }
};

const SystemConfig = {
  load() {
    const saved = localStorage.getItem('loan_system_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing config, resetting to default', e);
      }
    }
    return { ...DefaultConfig };
  },
  save(config) {
    localStorage.setItem('loan_system_config', JSON.stringify(config));
  }
};

// Main Predictor Engine
const LoanPredictor = {
  models: {},
  config: SystemConfig.load(),

  // Initialize and train all models
  async initModels(onProgress) {
    this.config = SystemConfig.load();
    const loanTypes = ['Home', 'Vehicle', 'Education', 'Personal', 'Business', 'Agricultural'];
    
    for (let idx = 0; idx < loanTypes.length; idx++) {
      const type = loanTypes[idx];
      const features = LoanFeatures[type];
      const model = new LogisticRegression(type, features);
      
      // Generate training data
      if (typeof window.LoanDataGenerator === 'undefined') {
        console.error('LoanDataGenerator is not loaded.');
        continue;
      }

      const rawData = window.LoanDataGenerator.generateData(type, 200);
      const X = [];
      const Y = [];

      rawData.forEach(item => {
        X.push(this.normalizeFeatures(item, type));
        Y.push(item.approved);
      });

      // Train model asynchronously
      await new Promise(resolve => {
        model.train(X, Y, 200, 0.25, (epoch, loss, acc) => {
          if (onProgress) {
            onProgress(type, epoch, loss, acc, idx / loanTypes.length);
          }
        });
        resolve();
      });

      this.models[type] = model;
    }
  },

  // Normalize inputs to [0, 1] based on configs
  normalizeValue(val, name) {
    const config = FeatureConfigs[name];
    if (!config) return val ? 1 : 0; // fallback for non-defined fields
    const clamped = Math.max(config.min, Math.min(config.max, val));
    return (clamped - config.min) / (config.max - config.min);
  },

  // Map raw UI input variables to model feature vector
  normalizeFeatures(raw, type) {
    const features = LoanFeatures[type];
    const normalized = [];

    // Calculate intermediate helper features
    const monthlyIncome = parseFloat(raw.monthlyIncome) || 0;
    const existingEMI = parseFloat(raw.existingEMI) || 0;
    const loanAmount = parseFloat(raw.loanAmount) || 0;
    const loanTenure = parseFloat(raw.loanTenure) || 5;
    const coapplicantIncome = parseFloat(raw.coapplicantIncome) || 0;
    const annualIncome = monthlyIncome ? monthlyIncome * 12 : (parseFloat(raw.annualIncome) || 0);

    const rate = this.config.interestRates[type] || 9.0;
    const monthlyRate = rate / 12 / 100;
    const months = loanTenure * 12;
    const newEMI = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1) || 0;

    const totalEMI = existingEMI + newEMI;
    
    // DTI calculation (Handling Zero Income cases, e.g. Students)
    let debtToIncome = 0;
    if (type === 'Education') {
      const parentIncome = coapplicantIncome || monthlyIncome || 1;
      debtToIncome = totalEMI / parentIncome;
    } else {
      debtToIncome = totalEMI / (monthlyIncome || 1);
    }

    // Asset Coverage ratio
    const bankBalance = parseFloat(raw.bankBalance) || 0;
    const assetsValue = parseFloat(raw.assetsValue) || 0;
    const assetCoverage = loanAmount ? (bankBalance + assetsValue) / loanAmount : 1;

    features.forEach(featName => {
      switch (featName) {
        case 'creditScore':
          normalized.push(this.normalizeValue(parseFloat(raw.creditScore) || 300, 'creditScore'));
          break;
        case 'monthlyIncome':
          normalized.push(this.normalizeValue(monthlyIncome, 'monthlyIncome'));
          break;
        case 'debtToIncome':
          normalized.push(this.normalizeValue(debtToIncome, 'debtToIncome'));
          break;
        case 'age':
          normalized.push(this.normalizeValue(parseFloat(raw.age) || 18, 'age'));
          break;
        case 'employmentType':
          normalized.push(raw.employmentType === 'Salaried' ? 1.0 : 0.0);
          break;
        case 'assetCoverage':
          normalized.push(this.normalizeValue(assetCoverage, 'assetCoverage'));
          break;
        case 'creditHistory':
          normalized.push(raw.creditHistory === 'Good' ? 1.0 : 0.0);
          break;
        case 'coapplicantIncome':
          normalized.push(this.normalizeValue(coapplicantIncome, 'coapplicantIncome'));
          break;
        case 'academicScore':
          normalized.push(this.normalizeValue(parseFloat(raw.academicScore) || 50, 'academicScore'));
          break;
        case 'admissionStatus':
          normalized.push(raw.admissionStatus === 'Confirmed' ? 1.0 : 0.0);
          break;
        case 'annualTurnover':
          normalized.push(this.normalizeValue(parseFloat(raw.annualTurnover) || 0, 'annualTurnover'));
          break;
        case 'businessAge':
          normalized.push(this.normalizeValue(parseFloat(raw.businessAge) || 0, 'businessAge'));
          break;
        case 'debtToProfit':
          const annualProfit = parseFloat(raw.annualProfit) || 1;
          const debtToProfit = (totalEMI * 12) / annualProfit;
          normalized.push(this.normalizeValue(debtToProfit, 'debtToProfit'));
          break;
        case 'taxReturnsFiled':
          normalized.push(raw.taxReturnsFiled === 'Yes' ? 1.0 : 0.0);
          break;
        case 'landSize':
          normalized.push(this.normalizeValue(parseFloat(raw.landSize) || 0, 'landSize'));
          break;
        case 'annualAgriIncome':
          normalized.push(this.normalizeValue(parseFloat(raw.annualAgriIncome) || 0, 'annualAgriIncome'));
          break;
        case 'farmerStatus':
          normalized.push(raw.farmerStatus === 'Owner' ? 1.0 : 0.0);
          break;
        default:
          normalized.push(0.5);
      }
    });

    return normalized;
  },

  // Check strict eligibility criteria (Heuristics)
  checkHardRules(raw, type) {
    const age = parseInt(raw.age) || 0;
    const creditScore = parseInt(raw.creditScore) || 300;
    const creditHistory = raw.creditHistory || 'Good';
    
    const reasons = [];

    // 1. Credit Score Threshold
    if (creditScore < this.config.minCreditScore) {
      reasons.push(`Credit score (${creditScore}) is below the required threshold of ${this.config.minCreditScore}.`);
    }

    // 2. Blacklist Credit History (severe)
    if (creditHistory === 'Bad' && (type === 'Personal' || type === 'Home' || type === 'Business')) {
      reasons.push('Unsatisfactory credit repayment history (Bad status).');
    }

    // 3. Age criteria based on loan type
    switch (type) {
      case 'Home':
        if (age < 21 || age > 65) reasons.push(`Age (${age}) is outside the acceptable range for Home Loans (21-65).`);
        break;
      case 'Vehicle':
        if (age < 18 || age > 70) reasons.push(`Age (${age}) is outside the acceptable range for Vehicle Loans (18-70).`);
        break;
      case 'Education':
        if (age < 16 || age > 30) reasons.push(`Age (${age}) is outside the acceptable range for Education Loans (16-30).`);
        if (raw.admissionStatus !== 'Confirmed') reasons.push('Confirmed admission letter from a recognized university is required.');
        break;
      case 'Personal':
        if (age < 21 || age > 60) reasons.push(`Age (${age}) is outside the acceptable range for Personal Loans (21-60).`);
        break;
      case 'Business':
        const bizAge = parseFloat(raw.businessAge) || 0;
        if (bizAge < this.config.minBusinessAge) {
          reasons.push(`Business age (${bizAge} years) is less than the required ${this.config.minBusinessAge} years.`);
        }
        if (age < 25 || age > 65) reasons.push(`Proprietor age (${age}) is outside the range for Business Loans (25-65).`);
        break;
      case 'Agricultural':
        if (age < 18 || age > 75) reasons.push(`Age (${age}) is outside the range for Agricultural Loans (18-75).`);
        break;
    }

    // 4. Extreme DTI check
    const monthlyIncome = parseFloat(raw.monthlyIncome) || 0;
    const existingEMI = parseFloat(raw.existingEMI) || 0;
    const loanAmount = parseFloat(raw.loanAmount) || 0;
    const loanTenure = parseFloat(raw.loanTenure) || 5;
    const coapplicantIncome = parseFloat(raw.coapplicantIncome) || 0;
    const rate = this.config.interestRates[type] || 9.0;
    
    const monthlyRate = rate / 12 / 100;
    const months = loanTenure * 12;
    const newEMI = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1) || 0;
    const totalEMI = existingEMI + newEMI;

    if (type === 'Education') {
      const parentIncome = coapplicantIncome || monthlyIncome || 1;
      if (totalEMI / parentIncome > 0.7) {
        reasons.push(`Total monthly EMI debt burden exceeds 70% of co-applicant income.`);
      }
    } else if (type === 'Business') {
      const annualProfit = parseFloat(raw.annualProfit) || 1;
      if ((totalEMI * 12) / annualProfit > 0.7) {
        reasons.push(`Total yearly debt obligations exceed 70% of business net profit.`);
      }
    } else {
      if (monthlyIncome > 0 && totalEMI / monthlyIncome > this.config.maxDTIRatio) {
        reasons.push(`Estimated total EMI (${Math.round(totalEMI)}) exceeds ${this.config.maxDTIRatio * 100}% of monthly income.`);
      }
    }

    return {
      passed: reasons.length === 0,
      reasons
    };
  },

  // Calculate maximum eligible loan
  calculateMaxLoan(raw, type) {
    const monthlyIncome = parseFloat(raw.monthlyIncome) || 0;
    const coapplicantIncome = parseFloat(raw.coapplicantIncome) || 0;
    const existingEMI = parseFloat(raw.existingEMI) || 0;
    const assetsValue = parseFloat(raw.assetsValue) || 0;
    const bankBalance = parseFloat(raw.bankBalance) || 0;
    const loanTenure = parseFloat(raw.loanTenure) || 15;
    const creditScore = parseInt(raw.creditScore) || 600;

    // Available monthly income for loan payment
    let baseIncome = monthlyIncome;
    if (type === 'Education') {
      baseIncome = coapplicantIncome || monthlyIncome;
    } else if (type === 'Business') {
      const annualProfit = parseFloat(raw.annualProfit) || 0;
      baseIncome = annualProfit / 12;
    } else if (type === 'Agricultural') {
      const annualAgriIncome = parseFloat(raw.annualAgriIncome) || 0;
      baseIncome = annualAgriIncome / 12;
    }

    // Multiply income threshold based on credit score
    let dtiMultiplier = 0.45;
    if (creditScore >= 750) dtiMultiplier = 0.55;
    else if (creditScore < 600) dtiMultiplier = 0.35;

    const maxEMI = (baseIncome * dtiMultiplier) - existingEMI;

    if (maxEMI <= 0) return 0;

    const rate = this.config.interestRates[type] || 9.0;
    const monthlyRate = rate / 12 / 100;
    const months = loanTenure * 12;

    // Max loan based on EMI capacity
    let maxLoanAmount = (maxEMI * (Math.pow(1 + monthlyRate, months) - 1)) / (monthlyRate * Math.pow(1 + monthlyRate, months));

    // LTV (Loan to Value) capping based on assets
    let ltvCap = Infinity;
    if (type === 'Home' && assetsValue > 0) {
      ltvCap = assetsValue * 0.85; // Max 85% of property/collateral value
    } else if (type === 'Vehicle' && assetsValue > 0) {
      ltvCap = assetsValue * 0.90; // Max 90% of vehicle value
    } else if (type === 'Business' && assetsValue > 0) {
      ltvCap = assetsValue * 0.70; // Max 70% of business assets
    } else if (type === 'Agricultural' && assetsValue > 0) {
      ltvCap = assetsValue * 0.75;
    } else {
      // General cap based on savings if no asset value is entered
      ltvCap = Math.max(100000, bankBalance * 5);
    }

    // Bound max eligibility to a reasonable absolute minimum/maximum
    const result = Math.max(0, Math.min(maxLoanAmount, ltvCap));
    return Math.round(result);
  },

  // Perform full loan prediction (ML + rules)
  evaluate(raw) {
    const type = raw.loanType;
    const model = this.models[type];
    
    if (!model || !model.isTrained) {
      return {
        approved: false,
        probability: 0,
        reasons: ['AI Model is not trained yet. Go to Sandbox and train the model first.'],
        maxEligibleLoan: 0,
        estimatedEMI: 0
      };
    }

    // 1. Run hard rules
    const ruleResult = this.checkHardRules(raw, type);

    // 2. Prepare features for ML Model
    const normalizedFeatures = this.normalizeFeatures(raw, type);
    
    // 3. Inference
    const rawProbability = model.predict(normalizedFeatures);
    
    // 4. Combine results (Hybrid model)
    let approved = rawProbability >= 0.5 && ruleResult.passed;
    let probability = Math.round(rawProbability * 100);

    // If rules failed, lower probability to represent rejection
    if (!ruleResult.passed) {
      approved = false;
      probability = Math.min(probability, 45); // cap at 45% if hard rules are failed
    }

    // 5. Generate descriptive reasons based on features and rules
    const reasons = [];
    
    if (!ruleResult.passed) {
      reasons.push(...ruleResult.reasons);
    } else {
      // Analyze weights for feature attribution
      const features = LoanFeatures[type];
      const normalizedVals = normalizedFeatures;
      const contributions = [];

      for (let i = 0; i < features.length; i++) {
        const weight = model.weights[i];
        const val = normalizedVals[i];
        const netContribution = weight * val;
        contributions.push({ name: features[i], weight, val, netContribution });
      }

      // Sort by absolute influence
      contributions.sort((a, b) => Math.abs(b.netContribution) - Math.abs(a.netContribution));

      // Pick top reasons
      contributions.slice(0, 3).forEach(c => {
        const isPositive = c.netContribution >= 0;
        
        switch (c.name) {
          case 'creditScore':
            if (raw.creditScore >= 720) {
              reasons.push('Exceptional credit score demonstrating excellent debt management.');
            } else if (raw.creditScore < 620) {
              reasons.push('Sub-optimal credit score indicating moderate financial risk.');
            }
            break;
          case 'debtToIncome':
            if (c.val < 0.35) {
              reasons.push('Low debt obligations relative to income, leaving ample capacity for repayment.');
            } else {
              reasons.push('Significant existing monthly debt obligations reducing free cash flow.');
            }
            break;
          case 'monthlyIncome':
          case 'annualTurnover':
          case 'annualAgriIncome':
            if (isPositive) {
              reasons.push('Strong regular income streams providing solid financial backing.');
            } else {
              reasons.push('Moderate income levels limits the maximum safe borrowing size.');
            }
            break;
          case 'creditHistory':
            if (raw.creditHistory === 'Good') {
              reasons.push('Perfect historical track record of consistent, timely loan repayments.');
            } else {
              reasons.push('History of credit defaults or delayed payments.');
            }
            break;
          case 'assetCoverage':
            if (isPositive) {
              reasons.push('Significant personal assets providing excellent loan collateralization.');
            }
            break;
          case 'businessAge':
            if (parseFloat(raw.businessAge) >= 5) {
              reasons.push('Established and stable business history over multiple financial cycles.');
            }
            break;
          case 'academicScore':
            if (parseFloat(raw.academicScore) >= 80) {
              reasons.push('Outstanding academic performance, indicating high career and earning potential.');
            }
            break;
        }
      });

      // Default backup reasons if explanations are sparse
      if (reasons.length === 0) {
        if (approved) reasons.push('Overall applicant financial parameters lie well within risk tolerances.');
        else reasons.push('Aggregated financial features indicate a higher risk than the acceptable model baseline.');
      }
    }

    // Identify critical drag/helper factor
    let criticalFactor = '';
    let criticalIsNegative = !approved;

    if (!ruleResult.passed) {
      criticalFactor = ruleResult.reasons[0]; // Take the first failed rule
      criticalIsNegative = true;
    } else {
      const features = LoanFeatures[type];
      const normalizedVals = normalizedFeatures;
      const contributions = [];

      for (let i = 0; i < features.length; i++) {
        const weight = model.weights[i];
        const val = normalizedVals[i];
        const netContribution = weight * val;
        contributions.push({ name: features[i], netContribution });
      }

      if (approved) {
        // Find most positive factor
        contributions.sort((a, b) => b.netContribution - a.netContribution);
        const topHelper = contributions[0];
        criticalIsNegative = false;
        
        switch (topHelper.name) {
          case 'creditScore':
            criticalFactor = "Excellent credit score is the main driver boosting your eligibility (+).";
            break;
          case 'debtToIncome':
            criticalFactor = "Ample financial capacity due to low debt commitments (+).";
            break;
          case 'monthlyIncome':
          case 'annualTurnover':
          case 'annualAgriIncome':
            criticalFactor = "Robust income and turnover streams strongly support your eligibility (+).";
            break;
          case 'creditHistory':
            criticalFactor = "Perfect historical track record of repayments (+).";
            break;
          case 'assetCoverage':
            criticalFactor = "Exceptional asset/collateral coverage ratio (+).";
            break;
          case 'businessAge':
            criticalFactor = "Long-standing business vintage provides high stability (+).";
            break;
          case 'academicScore':
            criticalFactor = "High academic merit boosts future earning potential (+).";
            break;
          default:
            criticalFactor = "Overall financial profile lies well within underwriting parameters (+).";
        }
      } else {
        // Find most negative factor
        contributions.sort((a, b) => a.netContribution - b.netContribution);
        const topDrag = contributions[0];
        criticalIsNegative = true;
        
        switch (topDrag.name) {
          case 'creditScore':
            criticalFactor = "Sub-optimal credit score is the primary factor lowering eligibility (-).";
            break;
          case 'debtToIncome':
            criticalFactor = "High debt commitments (DTI ratio) are pulling down eligibility (-).";
            break;
          case 'monthlyIncome':
          case 'annualTurnover':
          case 'annualAgriIncome':
            criticalFactor = "Moderate regular income stream relative to requested amount is lowering eligibility (-).";
            break;
          case 'creditHistory':
            criticalFactor = "History of credit defaults or poor repayment track is dragging eligibility (-).";
            break;
          case 'assetCoverage':
            criticalFactor = "Low asset/collateral coverage relative to loan size is reducing eligibility (-).";
            break;
          case 'businessAge':
            criticalFactor = "Shorter business operational vintage increases risk profile (-).";
            break;
          case 'academicScore':
            criticalFactor = "Sub-optimal academic record is dragging eligibility (-).";
            break;
          default:
            criticalFactor = "Aggregated financial features indicate a higher risk than model baseline (-).";
        }
      }
    }

    // 6. Calculate Max Loan and EMI
    const maxEligible = this.calculateMaxLoan(raw, type);
    
    // Estimate monthly EMI for the REQUESTED amount (or max amount if requested is higher)
    const activeLoanAmount = Math.min(parseFloat(raw.loanAmount) || 0, maxEligible || parseFloat(raw.loanAmount));
    const rate = this.config.interestRates[type] || 9.0;
    const monthlyRate = rate / 12 / 100;
    const tenureYears = parseFloat(raw.loanTenure) || 5;
    const months = tenureYears * 12;
    const estimatedEMI = (activeLoanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1) || 0;

    return {
      approved,
      probability,
      reasons,
      maxEligibleLoan: maxEligible,
      estimatedEMI: Math.round(estimatedEMI),
      criticalFactor,
      criticalIsNegative
    };
  }
};

// Expose to window
window.LoanPredictor = LoanPredictor;
