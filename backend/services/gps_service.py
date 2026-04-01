import math

def haversine_distance(lat1, lon1, lat2, lon2):
    """
    Calculate the great circle distance in meters between two points 
    on the earth (specified in decimal degrees)
    """
    # convert decimal degrees to radians 
    lon1, lat1, lon2, lat2 = map(math.radians, [lon1, lat1, lon2, lat2])

    # haversine formula 
    dlon = lon2 - lon1 
    dlat = lat2 - lat1 
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a)) 
    r = 6371000 # Radius of earth in meters
    return c * r

def is_within_radius(prof_lat, prof_lon, class_lat, class_lon, max_radius_meters=50):
    """
    Returns (is_within_limit, actual_distance_in_meters)
    """
    dist = haversine_distance(prof_lat, prof_lon, class_lat, class_lon)
    return dist <= max_radius_meters, dist
