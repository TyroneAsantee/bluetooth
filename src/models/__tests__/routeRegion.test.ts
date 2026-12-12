import { MIN_SPAN_METRES, ROUTE_MARGIN, routeRegion } from '../routeRegion';
import type { LocationPoint } from '../types';

function position(latitude: number, longitude: number): LocationPoint {
  return { timestampMs: 0, latitude, longitude };
}

describe('routeRegion', () => {
  it('centresOnTheRoute', () => {
    const region = routeRegion([position(59.3, 18.0), position(59.4, 18.2)]);
    expect(region?.latitude).toBeCloseTo(59.35, 10);
    expect(region?.longitude).toBeCloseTo(18.1, 10);
  });

  it('spansTheWholeRouteWithMargin', () => {
    const region = routeRegion([position(59.3, 18.0), position(59.4, 18.2)]);
    expect(region?.latitudeDelta).toBeCloseTo(0.1 * (1 + 2 * ROUTE_MARGIN), 10);
    expect(region?.longitudeDelta).toBeCloseTo(0.2 * (1 + 2 * ROUTE_MARGIN), 10);
  });

  it('neverZoomsCloserThanAboutAHundredMetres', () => {
    // One position: no span at all, so the minimum applies (100 m ≈ 0.0009° of latitude).
    const region = routeRegion([position(0, 0)]);
    expect(region?.latitudeDelta).toBeCloseTo(MIN_SPAN_METRES / 111_320, 10);
    expect(region?.longitudeDelta).toBeCloseTo(MIN_SPAN_METRES / 111_320, 10);
  });

  it('widensLongitudeForNorthernLatitudes', () => {
    // At 60° a degree of longitude is half as long, so 100 m needs twice the degrees.
    const region = routeRegion([position(60, 18)]);
    expect(region?.longitudeDelta).toBeCloseTo((2 * MIN_SPAN_METRES) / 111_320, 6);
  });

  it('skipsInvalidPositions', () => {
    const region = routeRegion([position(Number.NaN, 18), position(59.3, 18.0), position(59.4, 18.2)]);
    expect(region?.latitude).toBeCloseTo(59.35, 10);
  });

  it('returnsNullWithoutPositions', () => {
    expect(routeRegion([])).toBeNull();
    expect(routeRegion([position(Number.NaN, Number.NaN)])).toBeNull();
  });
});
