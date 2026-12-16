import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CustomerBookingModal } from "../components/CustomerBookingModal";

describe("CustomerBookingModal", () => {
  it("collects customer and trip details before confirming a booking", async () => {
    const onConfirm = vi.fn();
    render(
      <CustomerBookingModal
        open
        onOpenChange={() => {}}
        destination="Kyoto"
        packageTitle="7-day cultural journey"
        getTotalCost={() => "₹42,000"}
        getPriceSplit={() => ({
          total: "₹42,000",
          advance: "₹31,500",
          balance: "₹10,500",
          advancePercent: 75,
        })}
        cancellationPolicy="The advance is refundable according to the policy."
        freeCancellationCutoffDays={3}
        initialDate="2099-04-15"
        initialGuests={2}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: "Asha Rao" } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "asha@example.com" } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "9876543210" } });
    fireEvent.click(screen.getByRole("button", { name: /send otp/i }));
    const notice = (await screen.findByText(/demo mode: no sms is sent/i)).textContent ?? "";
    const code = notice.match(/\d{6}/)?.[0] ?? "";
    fireEvent.change(screen.getByLabelText(/6-digit otp/i), { target: { value: code } });
    fireEvent.click(screen.getByRole("button", { name: /^verify$/i }));
    await screen.findByText("Verified");
    fireEvent.change(screen.getByLabelText(/number of guests/i), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /submit booking request/i }));

    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Asha Rao",
        email: "asha@example.com",
        phone: "+919876543210",
        phoneCountryCode: "IN",
        phoneVerified: true,
        phoneVerifiedAt: expect.any(String),
        otpMode: "demo",
        date: "2099-04-15",
        guests: 3,
        policyAcceptedAt: expect.any(String),
      }),
    );
  });

  it("rejects a phone number that is too short", () => {
    const onConfirm = vi.fn();
    render(
      <CustomerBookingModal
        open
        onOpenChange={() => {}}
        destination="Kyoto"
        packageTitle="7-day cultural journey"
        getTotalCost={() => "₹42,000"}
        getPriceSplit={() => ({
          total: "₹42,000",
          advance: "₹31,500",
          balance: "₹10,500",
          advancePercent: 75,
        })}
        cancellationPolicy="The advance is refundable according to the policy."
        freeCancellationCutoffDays={3}
        initialDate="2099-04-15"
        initialGuests={2}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: "Asha Rao" } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "asha@example.com" } });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "123" } });

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/10-digit indian mobile number/i);
  });

  it("clears phone verification when the country or number changes", async () => {
    const onConfirm = vi.fn();
    render(
      <CustomerBookingModal
        open
        onOpenChange={() => {}}
        destination="Kyoto"
        packageTitle="7-day cultural journey"
        getTotalCost={() => "₹42,000"}
        getPriceSplit={() => ({
          total: "₹42,000",
          advance: "₹31,500",
          balance: "₹10,500",
          advancePercent: 75,
        })}
        cancellationPolicy="Policy"
        freeCancellationCutoffDays={3}
        initialDate="2099-04-15"
        initialGuests={2}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "9876543211" } });
    fireEvent.click(screen.getByRole("button", { name: /send otp/i }));
    const code =
      (await screen.findByText(/demo mode: no sms is sent/i)).textContent?.match(/\d{6}/)?.[0] ??
      "";
    fireEvent.change(screen.getByLabelText(/6-digit otp/i), { target: { value: code } });
    fireEvent.click(screen.getByRole("button", { name: /^verify$/i }));
    expect(await screen.findByText("Verified")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "9876543212" } });

    expect(screen.queryByText("Verified")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /submit booking request/i })).toBeDisabled();
  });
});
