import { ApplicationRiskEvaluation } from '@/model/ApplicationRiskEvaluation.js'
import { LoanValidation } from '@/model/LoanValidation.js'
import { evaluateLoanApplication } from '@/service/LoanRiskEvaluation.js'
import { APIGatewayProxyEvent, SQSEvent, SQSRecord } from 'aws-lambda'
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'

const sqsClient = new SQSClient({ region: process.env.AWS_REGION })

import '@/config/decimal-config'

export const handler = async (
  event: SQSEvent | APIGatewayProxyEvent
): Promise<{ statusCode: number; body: string }> => {
  console.log('Received event:', JSON.stringify(event, null, 2))

  let records: SQSRecord[] = []
  let isHttpRequest = false

  if ('body' in event && typeof event.body === 'string') {
    const parsedBody = JSON.parse(event.body) as SQSEvent
    records = parsedBody.Records || []
    isHttpRequest = true
  } else if ('Records' in event) {
    records = event.Records || []
  }

  if (records.length === 0) {
    console.log('No records to process.')

    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'No records to process.' })
    }
  }

  const validation = processRecord(records[0])

  if (!isHttpRequest) {
    await sqsClient.send(
      new SendMessageCommand({
        QueueUrl: process.env.RESPONSE_QUEUE_URL,
        MessageBody: JSON.stringify({
          originalMessageId: records[0].messageId,
          validation
        })
      })
    )
  }

  console.log('All records processed successfully.')

  return {
    statusCode: 200,
    body: JSON.stringify(validation)
  }
}

const processRecord = (record: SQSRecord): LoanValidation => {
  try {
    console.log('Processing record:', record.messageId)

    const application = JSON.parse(record.body) as ApplicationRiskEvaluation

    const evaluationResult = evaluateLoanApplication(application)

    console.log(`Successfulaly processed record: ${record.messageId}`)

    return evaluationResult
  } catch (error) {
    console.error(`Error processing record ${record.messageId}:`, error)
    throw error
  }
}
