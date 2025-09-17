import { ApplicationRiskEvaluation } from '@/model/ApplicationRiskEvaluation.js'
import { LoanStatus } from '@/model/LoanStatus.js'
import { LoanValidation, PaymentDetails } from '@/model/LoanValidation.js'
import {
  calculateMaxDebtCapacity,
  calculateMonthlyPayment,
  RESULT_SCALE
} from '@/util/ApplicationCalculatorUtils.js'
import { Decimal } from 'decimal.js'

export const evaluateLoanApplication = (
  application: ApplicationRiskEvaluation
): LoanValidation => {
  const id = application.id

  // Calculate max debt capacity based on base salary
  const maxDebtCapacity = calculateMaxDebtCapacity(application.baseSalary)

  // Calculate current monthly debt from active loans
  let currentMonthlyDebt = new Decimal(0)

  application.activeApplications.forEach((loan) => {
    const monthlyPayment = calculateMonthlyPayment({
      amount: loan.amount,
      interestRate: loan.interestRate,
      term: loan.term
    })
    currentMonthlyDebt = currentMonthlyDebt.plus(new Decimal(monthlyPayment))
  })

  currentMonthlyDebt = currentMonthlyDebt.toDecimalPlaces(
    RESULT_SCALE,
    Decimal.ROUND_HALF_UP
  )

  // Determine available debt capacity
  const availableDebtCapacity = new Decimal(maxDebtCapacity).minus(
    currentMonthlyDebt
  )

  // Calculate monthly payment for the new application
  const monthlyPayment = calculateMonthlyPayment({
    amount: application.amount,
    interestRate: application.interestRate,
    term: application.term
  })

  // Determine loan status
  let status = LoanStatus.REJECTED

  if (new Decimal(monthlyPayment).lessThanOrEqualTo(availableDebtCapacity)) {
    status = LoanStatus.APPROVED

    if (application.amount > application.baseSalary * 5) {
      status = LoanStatus.MANUAL_REVIEW
    }
  }

  // If rejected or manual review, return without payment details
  if (status !== LoanStatus.APPROVED) {
    return { id, status, paymentDetail: [] }
  }

  // Generate payment schedule
  const paymentDetail: PaymentDetails[] = []

  let balance = new Decimal(application.amount)
  const monthlyInterestRate = new Decimal(application.interestRate)
  const monthlyPaymentDecimal = new Decimal(monthlyPayment)

  for (let month = 1; month <= application.term; month++) {
    const interest = balance
      .mul(monthlyInterestRate)
      .toDecimalPlaces(RESULT_SCALE, Decimal.ROUND_HALF_UP)

    let principal = monthlyPaymentDecimal.minus(interest)

    if (month === application.term) {
      principal = balance
    } else {
      principal = principal.toDecimalPlaces(RESULT_SCALE, Decimal.ROUND_HALF_UP)
    }

    balance = balance.minus(principal)

    paymentDetail.push({
      month,
      installment: monthlyPaymentDecimal.toNumber(),
      principal: principal.toNumber(),
      interest: interest.toNumber(),
      balance: balance.greaterThan(0)
        ? balance
            .toDecimalPlaces(RESULT_SCALE, Decimal.ROUND_HALF_UP)
            .toNumber()
        : 0
    })
  }

  return {
    id,
    status,
    paymentDetail
  }
}
