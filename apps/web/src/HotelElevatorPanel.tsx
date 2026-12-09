import {
  hotelElevatorDestination,
  hotelElevatorStops,
  type HotelElevatorDestination,
} from "./hotel-elevator.ts";

type Props = {
  currentWorldId: string;
  onChoose: (destination: HotelElevatorDestination) => void;
};

export function HotelElevatorPanel({ currentWorldId, onChoose }: Props) {
  if (!hotelElevatorStops.some((stop) => stop.worldId === currentWorldId)) {
    return null;
  }

  return (
    <div className="dialog-tabs" role="group" aria-label="Chọn tầng thang máy">
      {hotelElevatorStops.map((stop) => {
        const destination = hotelElevatorDestination(
          currentWorldId,
          stop.floor,
        );
        return (
          <button
            key={stop.floor}
            type="button"
            disabled={!destination}
            aria-current={!destination ? "location" : undefined}
            onClick={() => {
              if (destination) onChoose(destination);
            }}
          >
            {stop.label}
            {!destination && " · Tầng hiện tại"}
          </button>
        );
      })}
    </div>
  );
}
