"""Mock payment gateway for MVP. Replace with real gateway in production."""
import uuid
import random


def process_payment(amount, payment_method, payment_details=None):
    """
    Mock payment processing.
    Returns a dict with status and transaction_id.
    In production, integrate with Razorpay / Stripe / PayU.
    """
    # Simulate 95% success rate
    success = random.random() < 0.95

    transaction_id = str(uuid.uuid4()).replace('-', '').upper()[:16]

    if success:
        return {
            'status': 'success',
            'transaction_id': transaction_id,
            'gateway_response': {
                'message': 'Payment processed successfully',
                'method': payment_method,
                'amount': str(amount),
                'mock': True,
            }
        }
    else:
        return {
            'status': 'failed',
            'transaction_id': transaction_id,
            'gateway_response': {
                'message': 'Payment declined by bank',
                'method': payment_method,
                'amount': str(amount),
                'mock': True,
            }
        }


def process_refund(transaction_id, amount):
    """Mock refund processing."""
    refund_id = str(uuid.uuid4()).replace('-', '').upper()[:16]
    return {
        'status': 'refunded',
        'refund_id': refund_id,
        'gateway_response': {
            'message': 'Refund processed successfully',
            'original_transaction': transaction_id,
            'amount': str(amount),
            'mock': True,
        }
    }