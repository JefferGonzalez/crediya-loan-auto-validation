import { LoanStatus } from '@/model/LoanStatus.js'

export interface LoanValidation {
  id: string
  status: LoanStatus
  paymentDetail: PaymentDetails[]
}

export interface PaymentDetails {
  month: number
  installment: number
  principal: number
  interest: number
  balance: number
}
