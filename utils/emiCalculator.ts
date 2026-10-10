export interface EMIResult {
  monthlyEMI: number;
  totalInterest: number;
  totalPayment: number;
  formattedMonthlyEMI: string;
  formattedTotalInterest: string;
  formattedTotalPayment: string;
}

export function calculateEMI(principal: number, annualRate: number, tenureMonths: number): EMIResult {
  const monthlyRate = annualRate / (12 * 100);
  
  let monthlyEMI = 0;
  if (monthlyRate === 0) {
    monthlyEMI = principal / tenureMonths;
  } else {
    monthlyEMI =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
      (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  }

  const totalPayment = monthlyEMI * tenureMonths;
  const totalInterest = Math.max(0, totalPayment - principal);

  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  return {
    monthlyEMI: Math.round(monthlyEMI),
    totalInterest: Math.round(totalInterest),
    totalPayment: Math.round(totalPayment),
    formattedMonthlyEMI: formatter.format(Math.round(monthlyEMI)),
    formattedTotalInterest: formatter.format(Math.round(totalInterest)),
    formattedTotalPayment: formatter.format(Math.round(totalPayment)),
  };
}
