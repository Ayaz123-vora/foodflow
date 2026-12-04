import { FiCheck, FiXCircle } from 'react-icons/fi';

const STEPS = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
];

export default function OrderStepper({ currentStatus, cancellationReason }) {
  if (currentStatus === 'Cancelled') {
    return (
      <div className="cancelled-banner">
        <FiXCircle size={22} />
        <div>
          <strong>Order Cancelled</strong>
          {cancellationReason && <p>{cancellationReason}</p>}
        </div>
      </div>
    );
  }

  const currentIdx = STEPS.indexOf(currentStatus);

  return (
    <div className="order-stepper">
      {STEPS.map((step, idx) => {
        const isCompleted = idx < currentIdx || (currentStatus === 'Delivered' && idx === currentIdx);
        const isCurrent = idx === currentIdx && currentStatus !== 'Delivered';

        return (
          <div
            key={step}
            className={`stepper-step ${isCompleted ? 'completed' : ''} ${
              isCurrent ? 'current' : ''
            }`}
          >
            <div className="stepper-dot">
              {isCompleted ? <FiCheck size={14} /> : isCurrent ? '●' : '○'}
            </div>
            <span className="stepper-label">{step}</span>
          </div>
        );
      })}
    </div>
  );
}
