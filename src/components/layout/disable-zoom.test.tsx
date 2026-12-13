import React from "react";
import { render } from "@testing-library/react";
import { DisableZoom } from "./disable-zoom";

describe("DisableZoom", () => {
  it("prevents default on Safari gesturestart events", () => {
    render(<DisableZoom />);
    const event = new Event("gesturestart", { cancelable: true });
    const spy = jest.spyOn(event, "preventDefault");

    document.dispatchEvent(event);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("prevents default on multi-touch touchmove events but allows single-touch scrolling", () => {
    render(<DisableZoom />);

    const singleTouch = new Event("touchmove", { cancelable: true });
    Object.defineProperty(singleTouch, "touches", { value: [{ identifier: 1 }] });
    const singleSpy = jest.spyOn(singleTouch, "preventDefault");
    document.dispatchEvent(singleTouch);
    expect(singleSpy).not.toHaveBeenCalled();

    const multiTouch = new Event("touchmove", { cancelable: true });
    Object.defineProperty(multiTouch, "touches", {
      value: [{ identifier: 1 }, { identifier: 2 }],
    });
    const multiSpy = jest.spyOn(multiTouch, "preventDefault");
    document.dispatchEvent(multiTouch);
    expect(multiSpy).toHaveBeenCalledTimes(1);
  });
});
