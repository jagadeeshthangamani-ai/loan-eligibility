/**
 * Mock Data Generator for Loan Eligibility System
 * Generates synthetic historical records for training client-side ML models.
 */

const LoanDataGenerator = {
  // Helper to generate a random number within range
  randomRange(min, max) {
    return Math.random() * (max - min) + min;
  },

  // Helper to pick a random element from an array
  randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // Calculate EMI based on Loan Amount, Annual Interest Rate, and Tenure (Years)
  calculateEMI(amount, rate, years) {
    const monthlyRate = rate / 12 / 100;
    const months = years * 12;
    return (amount * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
  },

  // Generate data for Home Loan
  generateHomeLoanData(count = 250) {
    const data = [];
    for (let i = 0; i < count; i++) {
      const creditScore = Math.floor(this.randomRange(350, 850));
      const monthlyIncome = Math.floor(this.randomRange(25000, 200000));
      const existingEMI = Math.random() > 0.4 ? Math.floor(this.randomRange(2000, monthlyIncome * 0.3)) : 0;
      const loanAmount = Math.floor(this.randomRange(500000, 8000000));
      const loanTenure = Math.floor(this.randomRange(5, 30));
      const age = Math.floor(this.randomRange(20, 70));
      const employmentType = this.randomChoice(['Salaried', 'Self-employed']);
      const propertyArea = this.randomChoice(['Urban', 'Semi-Urban', 'Rural']);
      const creditHistory = Math.random() > 0.15 ? 1 : 0; // 1 = Good, 0 = Bad
      const dependents = Math.floor(this.randomRange(0, 4));
      const education = this.randomChoice(['Graduate', 'Non-Graduate']);
      const bankBalance = Math.floor(this.randomRange(10000, monthlyIncome * 4));
      const assetsValue = Math.floor(this.randomRange(loanAmount * 0.2, loanAmount * 2));

      // Compute estimated interest rate and EMI
      const rate = 8.5; // average home loan interest
      const newEMI = this.calculateEMI(loanAmount, rate, loanTenure);
      const totalEMI = existingEMI + newEMI;
      const debtToIncome = totalEMI / monthlyIncome;

      // Logic for mock approval
      let score = 0.0;
      
      // Credit score impact (high weight)
      if (creditScore >= 750) score += 0.4;
      else if (creditScore >= 650) score += 0.2;
      else if (creditScore >= 550) score += 0.0;
      else score -= 0.3;

      // Credit history impact (veto-like)
      if (creditHistory === 1) score += 0.3;
      else score -= 0.6;

      // Debt to income ratio impact
      if (debtToIncome <= 0.4) score += 0.2;
      else if (debtToIncome <= 0.55) score += 0.0;
      else score -= 0.4;

      // Age range check
      if (age >= 21 && age <= 65) score += 0.1;
      else score -= 0.2;

      // Employment stability
      if (employmentType === 'Salaried') score += 0.1;

      // Asset coverage ratio
      const assetCoverage = (assetsValue + bankBalance) / loanAmount;
      if (assetCoverage > 1.2) score += 0.1;
      
      // Final decision with a bit of noise
      const noise = this.randomRange(-0.05, 0.05);
      const approved = (score + noise) >= 0.25 ? 1 : 0;

      data.push({
        name: `Applicant ${i + 1}`,
        age,
        gender: this.randomChoice(['Male', 'Female', 'Other']),
        maritalStatus: this.randomChoice(['Married', 'Single']),
        employmentType,
        monthlyIncome,
        annualIncome: monthlyIncome * 12,
        existingEMI,
        creditScore,
        creditHistory: creditHistory ? 'Good' : 'Bad',
        loanType: 'Home',
        loanAmount,
        loanTenure,
        propertyArea,
        existingLoans: existingEMI > 0 ? 'Yes' : 'No',
        coapplicantIncome: Math.random() > 0.5 ? Math.floor(this.randomRange(15000, 80000)) : 0,
        dependents,
        education,
        bankBalance,
        assetsValue,
        approved
      });
    }
    return data;
  },

  // Generate data for Vehicle Loan
  generateVehicleLoanData(count = 200) {
    const data = [];
    for (let i = 0; i < count; i++) {
      const creditScore = Math.floor(this.randomRange(350, 850));
      const monthlyIncome = Math.floor(this.randomRange(15000, 120000));
      const existingEMI = Math.random() > 0.3 ? Math.floor(this.randomRange(1000, monthlyIncome * 0.25)) : 0;
      const loanAmount = Math.floor(this.randomRange(200000, 2000000));
      const loanTenure = Math.floor(this.randomRange(2, 7)); // 2 to 7 years
      const age = Math.floor(this.randomRange(18, 75));
      const employmentType = this.randomChoice(['Salaried', 'Self-employed']);
      const creditHistory = Math.random() > 0.2 ? 1 : 0;
      const bankBalance = Math.floor(this.randomRange(5000, monthlyIncome * 2));
      const assetsValue = Math.floor(this.randomRange(50000, 500000));

      const rate = 10.5; // vehicle interest rate
      const newEMI = this.calculateEMI(loanAmount, rate, loanTenure);
      const debtToIncome = (existingEMI + newEMI) / monthlyIncome;

      let score = 0.0;
      if (creditScore >= 700) score += 0.45;
      else if (creditScore >= 600) score += 0.2;
      else score -= 0.3;

      if (creditHistory === 1) score += 0.25;
      else score -= 0.5;

      if (debtToIncome <= 0.45) score += 0.2;
      else score -= 0.3;

      if (age >= 18 && age <= 70) score += 0.1;
      else score -= 0.3;

      const noise = this.randomRange(-0.05, 0.05);
      const approved = (score + noise) >= 0.2 ? 1 : 0;

      data.push({
        name: `Applicant ${i + 1}`,
        age,
        gender: this.randomChoice(['Male', 'Female', 'Other']),
        maritalStatus: this.randomChoice(['Married', 'Single']),
        employmentType,
        monthlyIncome,
        annualIncome: monthlyIncome * 12,
        existingEMI,
        creditScore,
        creditHistory: creditHistory ? 'Good' : 'Bad',
        loanType: 'Vehicle',
        loanAmount,
        loanTenure,
        propertyArea: this.randomChoice(['Urban', 'Semi-Urban', 'Rural']),
        existingLoans: existingEMI > 0 ? 'Yes' : 'No',
        coapplicantIncome: 0,
        dependents: Math.floor(this.randomRange(0, 3)),
        education: this.randomChoice(['Graduate', 'Non-Graduate']),
        bankBalance,
        assetsValue,
        approved
      });
    }
    return data;
  },

  // Generate data for Education Loan
  generateEducationLoanData(count = 200) {
    const data = [];
    for (let i = 0; i < count; i++) {
      const parentCreditScore = Math.floor(this.randomRange(400, 850));
      const coapplicantIncome = Math.floor(this.randomRange(20000, 150000)); // parent's income
      const existingEMI = Math.random() > 0.2 ? Math.floor(this.randomRange(1000, coapplicantIncome * 0.2)) : 0;
      const loanAmount = Math.floor(this.randomRange(100000, 3000000));
      const loanTenure = Math.floor(this.randomRange(4, 15)); // 4 to 15 years
      const age = Math.floor(this.randomRange(16, 30));
      const academicScore = Math.floor(this.randomRange(50, 100)); // Percentage
      const admissionStatus = Math.random() > 0.15 ? 1 : 0; // 1 = Confirmed in Recognized Inst, 0 = Pending/Unrecognized

      const rate = 9.0;
      const newEMI = this.calculateEMI(loanAmount, rate, loanTenure);
      const debtToIncome = (existingEMI + newEMI) / (coapplicantIncome + 1);

      let score = 0.0;
      if (parentCreditScore >= 700) score += 0.3;
      else if (parentCreditScore >= 600) score += 0.1;
      else score -= 0.2;

      if (admissionStatus === 1) score += 0.4;
      else score -= 0.5;

      if (academicScore >= 80) score += 0.2;
      else if (academicScore >= 65) score += 0.1;
      else score -= 0.15;

      if (debtToIncome <= 0.5) score += 0.1;
      else score -= 0.2;

      const noise = this.randomRange(-0.05, 0.05);
      const approved = (score + noise) >= 0.25 ? 1 : 0;

      data.push({
        name: `Applicant ${i + 1}`,
        age,
        gender: this.randomChoice(['Male', 'Female', 'Other']),
        maritalStatus: 'Single',
        employmentType: 'Student',
        monthlyIncome: 0,
        annualIncome: 0,
        existingEMI,
        creditScore: parentCreditScore, // Parent's credit score serves as applicant's score
        creditHistory: parentCreditScore >= 650 ? 'Good' : 'Bad',
        loanType: 'Education',
        loanAmount,
        loanTenure,
        propertyArea: this.randomChoice(['Urban', 'Semi-Urban', 'Rural']),
        existingLoans: existingEMI > 0 ? 'Yes' : 'No',
        coapplicantIncome,
        dependents: Math.floor(this.randomRange(0, 2)),
        education: academicScore >= 60 ? 'Graduate' : 'Non-Graduate', // simplified mapping
        bankBalance: Math.floor(this.randomRange(2000, 100000)),
        assetsValue: Math.floor(this.randomRange(10000, 1000000)),
        admissionStatus: admissionStatus ? 'Confirmed' : 'Pending',
        academicScore,
        approved
      });
    }
    return data;
  },

  // Generate data for Personal Loan
  generatePersonalLoanData(count = 250) {
    const data = [];
    for (let i = 0; i < count; i++) {
      const creditScore = Math.floor(this.randomRange(300, 850));
      const monthlyIncome = Math.floor(this.randomRange(20000, 150000));
      const existingEMI = Math.random() > 0.4 ? Math.floor(this.randomRange(2000, monthlyIncome * 0.35)) : 0;
      const loanAmount = Math.floor(this.randomRange(50000, 1500000));
      const loanTenure = Math.floor(this.randomRange(1, 5)); // 1 to 5 years
      const age = Math.floor(this.randomRange(21, 60));
      const employmentType = this.randomChoice(['Salaried', 'Self-employed']);
      const creditHistory = Math.random() > 0.25 ? 1 : 0;
      const bankBalance = Math.floor(this.randomRange(2000, monthlyIncome * 1.5));
      const assetsValue = Math.floor(this.randomRange(0, 500000));

      const rate = 13.5; // higher rate for personal loan
      const newEMI = this.calculateEMI(loanAmount, rate, loanTenure);
      const debtToIncome = (existingEMI + newEMI) / monthlyIncome;

      let score = 0.0;
      if (creditScore >= 720) score += 0.5;
      else if (creditScore >= 650) score += 0.2;
      else score -= 0.4;

      if (creditHistory === 1) score += 0.3;
      else score -= 0.6;

      if (debtToIncome <= 0.35) score += 0.2;
      else if (debtToIncome <= 0.5) score += 0.0;
      else score -= 0.4;

      if (employmentType === 'Salaried') score += 0.1; // Banks prefer salaried for personal loans
      else score -= 0.1;

      const noise = this.randomRange(-0.05, 0.05);
      const approved = (score + noise) >= 0.2 ? 1 : 0;

      data.push({
        name: `Applicant ${i + 1}`,
        age,
        gender: this.randomChoice(['Male', 'Female', 'Other']),
        maritalStatus: this.randomChoice(['Married', 'Single']),
        employmentType,
        monthlyIncome,
        annualIncome: monthlyIncome * 12,
        existingEMI,
        creditScore,
        creditHistory: creditHistory ? 'Good' : 'Bad',
        loanType: 'Personal',
        loanAmount,
        loanTenure,
        propertyArea: this.randomChoice(['Urban', 'Semi-Urban', 'Rural']),
        existingLoans: existingEMI > 0 ? 'Yes' : 'No',
        coapplicantIncome: 0,
        dependents: Math.floor(this.randomRange(0, 3)),
        education: this.randomChoice(['Graduate', 'Non-Graduate']),
        bankBalance,
        assetsValue,
        approved
      });
    }
    return data;
  },

  // Generate data for Business Loan
  generateBusinessLoanData(count = 200) {
    const data = [];
    for (let i = 0; i < count; i++) {
      const creditScore = Math.floor(this.randomRange(400, 850));
      const annualTurnover = Math.floor(this.randomRange(500000, 20000000));
      const annualProfit = Math.floor(annualTurnover * this.randomRange(0.05, 0.3)); // 5% to 30% profit margin
      const monthlyIncome = Math.floor(annualProfit / 12);
      const businessAge = Math.floor(this.randomRange(0.5, 15)); // years in business
      const existingEMI = Math.random() > 0.5 ? Math.floor(this.randomRange(5000, monthlyIncome * 0.3)) : 0;
      const loanAmount = Math.floor(this.randomRange(500000, 10000000));
      const loanTenure = Math.floor(this.randomRange(1, 10)); // 1 to 10 years
      const taxReturnsFiled = Math.random() > 0.2 ? 1 : 0;
      const creditHistory = Math.random() > 0.15 ? 1 : 0;
      const bankBalance = Math.floor(this.randomRange(50000, annualTurnover * 0.1));
      const assetsValue = Math.floor(this.randomRange(loanAmount * 0.5, loanAmount * 3));

      const rate = 12.0;
      const newEMI = this.calculateEMI(loanAmount, rate, loanTenure);
      const debtToProfit = (existingEMI * 12 + newEMI * 12) / annualProfit;

      let score = 0.0;
      if (creditScore >= 700) score += 0.3;
      else if (creditScore >= 600) score += 0.1;
      else score -= 0.3;

      if (businessAge >= 3) score += 0.25;
      else if (businessAge >= 2) score += 0.1;
      else score -= 0.4; // business < 2 years is very risky

      if (taxReturnsFiled === 1) score += 0.15;
      else score -= 0.3;

      if (debtToProfit <= 0.4) score += 0.2;
      else score -= 0.3;

      if (creditHistory === 1) score += 0.1;
      else score -= 0.4;

      const noise = this.randomRange(-0.05, 0.05);
      const approved = (score + noise) >= 0.15 ? 1 : 0;

      data.push({
        name: `Applicant ${i + 1}`,
        age: Math.floor(this.randomRange(25, 65)),
        gender: this.randomChoice(['Male', 'Female', 'Other']),
        maritalStatus: this.randomChoice(['Married', 'Single']),
        employmentType: 'Self-employed',
        monthlyIncome,
        annualIncome: annualProfit, // annual business profit is treated as annual income
        existingEMI,
        creditScore,
        creditHistory: creditHistory ? 'Good' : 'Bad',
        loanType: 'Business',
        loanAmount,
        loanTenure,
        propertyArea: this.randomChoice(['Urban', 'Semi-Urban', 'Rural']),
        existingLoans: existingEMI > 0 ? 'Yes' : 'No',
        coapplicantIncome: 0,
        dependents: Math.floor(this.randomRange(0, 4)),
        education: this.randomChoice(['Graduate', 'Non-Graduate']),
        bankBalance,
        assetsValue,
        businessAge,
        annualTurnover,
        annualProfit,
        taxReturnsFiled: taxReturnsFiled ? 'Yes' : 'No',
        approved
      });
    }
    return data;
  },

  // Generate data for Agricultural Loan
  generateAgriculturalLoanData(count = 150) {
    const data = [];
    for (let i = 0; i < count; i++) {
      const creditScore = Math.floor(this.randomRange(300, 850));
      const landSize = Math.floor(this.randomRange(1, 40)); // Acres
      const annualAgriIncome = Math.floor(landSize * this.randomRange(15000, 45000));
      const monthlyIncome = Math.floor(annualAgriIncome / 12);
      const existingEMI = Math.random() > 0.3 ? Math.floor(this.randomRange(500, monthlyIncome * 0.2)) : 0;
      const loanAmount = Math.floor(this.randomRange(50000, 2000000));
      const loanTenure = Math.floor(this.randomRange(1, 7)); // years
      const farmerStatus = this.randomChoice(['Owner', 'Tenant']);
      const cropType = this.randomChoice(['Cash Crop', 'Food Crop', 'Horticulture']);
      const creditHistory = Math.random() > 0.2 ? 1 : 0;
      const bankBalance = Math.floor(this.randomRange(2000, monthlyIncome * 3));
      const assetsValue = Math.floor(landSize * 150000); // Value of agricultural land

      const rate = 6.0; // subsidized agri loan rates
      const newEMI = this.calculateEMI(loanAmount, rate, loanTenure);
      const debtToIncome = (existingEMI + newEMI) / monthlyIncome;

      let score = 0.0;
      if (creditScore >= 650) score += 0.25;
      else if (creditScore >= 550) score += 0.1;
      else score -= 0.15;

      if (farmerStatus === 'Owner') score += 0.25; // Landowners are much preferred
      else score += 0.05;

      if (landSize >= 5) score += 0.2;
      
      if (debtToIncome <= 0.45) score += 0.2;
      else score -= 0.3;

      if (creditHistory === 1) score += 0.15;
      else score -= 0.4;

      const noise = this.randomRange(-0.05, 0.05);
      const approved = (score + noise) >= 0.2 ? 1 : 0;

      data.push({
        name: `Applicant ${i + 1}`,
        age: Math.floor(this.randomRange(18, 75)),
        gender: this.randomChoice(['Male', 'Female', 'Other']),
        maritalStatus: this.randomChoice(['Married', 'Single']),
        employmentType: 'Farmer',
        monthlyIncome,
        annualIncome: annualAgriIncome,
        existingEMI,
        creditScore,
        creditHistory: creditHistory ? 'Good' : 'Bad',
        loanType: 'Agricultural',
        loanAmount,
        loanTenure,
        propertyArea: 'Rural',
        existingLoans: existingEMI > 0 ? 'Yes' : 'No',
        coapplicantIncome: 0,
        dependents: Math.floor(this.randomRange(0, 5)),
        education: this.randomChoice(['Graduate', 'Non-Graduate']),
        bankBalance,
        assetsValue,
        landSize,
        farmerStatus,
        cropType,
        approved
      });
    }
    return data;
  },

  // Master generator method based on loan type
  generateData(loanType, count) {
    switch (loanType) {
      case 'Home':
        return this.generateHomeLoanData(count);
      case 'Vehicle':
        return this.generateVehicleLoanData(count);
      case 'Education':
        return this.generateEducationLoanData(count);
      case 'Personal':
        return this.generatePersonalLoanData(count);
      case 'Business':
        return this.generateBusinessLoanData(count);
      case 'Agricultural':
        return this.generateAgriculturalLoanData(count);
      default:
        return this.generatePersonalLoanData(count);
    }
  }
};

// Expose on window if in browser, or export if using modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LoanDataGenerator;
} else {
  window.LoanDataGenerator = LoanDataGenerator;
}
