import json, math, sys, xml.etree.ElementTree as ET
count = 0
failures = []
for line in sys.stdin:
    item = json.loads(line)
    count += 1
    try:
        root = ET.fromstring(item['svg'])
        assert root.tag == '{http://www.w3.org/2000/svg}svg'
        box = list(map(float, root.attrib['viewBox'].split()))
        assert len(box) == 4 and all(map(math.isfinite, box)) and min(box[2:]) > 0
        for element in root.iter():
            for attr in ('width', 'height', 'r', 'rx', 'ry'):
                if attr in element.attrib:
                    value = element.attrib[attr].rstrip('%')
                    assert math.isfinite(float(value)) and float(value) >= 0
    except Exception as err:
        failures.append(f"{item['theme']}/{item['palette']}/{item['layout']}: {err!r}")
print(f'XML parsed={count} invalid={len(failures)}')
for failure in failures[:25]:
    print(failure)
sys.exit(bool(failures) or not count)
