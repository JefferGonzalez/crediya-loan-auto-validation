import { Decimal } from 'decimal.js'

interface Props {
  amount: number
  interestRate: number
  term: number
}

export const RESULT_SCALE = 2

const MAX_DEBT_TO_INCOME_RATIO = 0.35

export const calculateMonthlyPayment = ({
  amount,
  interestRate,
  term
}: Props): string => {
  const amountDecimal = new Decimal(amount)
  const interestDecimal = new Decimal(interestRate)
  const termDecimal = new Decimal(term)

  if (interestDecimal.equals(0)) {
    return amountDecimal
      .dividedBy(termDecimal)
      .toDecimalPlaces(RESULT_SCALE, Decimal.ROUND_HALF_UP)
      .toString()
  }

  // R = (amount * interestRate) / (1 - (1 + interestRate)^(-term))
  const numerator = amountDecimal.mul(interestDecimal)
  const onePlusRate = new Decimal(1).plus(interestDecimal)
  const powerResult = onePlusRate.pow(termDecimal)
  const denominator = new Decimal(1).minus(
    new Decimal(1).dividedBy(powerResult)
  )

  return numerator
    .dividedBy(denominator)
    .toDecimalPlaces(RESULT_SCALE, Decimal.ROUND_HALF_UP)
    .toString()
}

export const calculateMaxDebtCapacity = (baseSalary: number): string => {
  const incomeDecimal = new Decimal(baseSalary)
  const maxCapacityRate = new Decimal(MAX_DEBT_TO_INCOME_RATIO)

  return incomeDecimal
    .mul(maxCapacityRate)
    .toDecimalPlaces(RESULT_SCALE, Decimal.ROUND_HALF_UP)
    .toString()
}
