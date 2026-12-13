<?php
namespace PlanarGallery;

defined( 'ABSPATH' ) || exit;

// Render the catalog in the same response as the gallery. No separate public
// feed or API key is needed, and a Coming Soon screen has no gallery to index.
function gallery_schema( $works, $work, $featured, $archive ) {
    $data = [ '@context' => 'https://schema.org' ];
    if ( $archive || $featured ) {
        $data['@type'] = 'ItemList';
        $data['itemListElement'] = [];
        foreach ( $works as $item ) {
            $data['itemListElement'][] = [
                '@type' => 'ListItem', 'position' => count( $data['itemListElement'] ) + 1,
                'name' => $item['title'], 'url' => $item['url'],
            ];
        }
    } else {
        $data = artwork_schema( $work );
    }
    echo '<script type="application/ld+json" class="planar-catalog">' .
        wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES ) . '</script>';
}

function artwork_schema( $work ) {
    $data = [ '@context' => 'https://schema.org' ];
    $data += [
        '@type' => 'VisualArtwork', '@id' => $work['url'] . '#artwork',
        'name' => $work['title'], 'url' => $work['url'],
        'description' => $work['description'], 'artMedium' => 'AI-generated digital art',
        'isAccessibleForFree' => true, 'identifier' => $work['print_code'],
        'isPartOf' => [ '@type' => 'CollectionPage', 'name' => $work['collection'], 'url' => $work['collection_url'] ],
        'image' => [],
    ];
    if ( $work['plane'] ) {
        $data['about'] = [ '@type' => 'Place', 'name' => $work['plane'] ];
    }
    if ( $work['link'] ) {
        $data['isBasedOn'] = array_filter( [
            '@type' => 'CreativeWork', 'url' => $work['link'], 'name' => $work['card_name'],
            'creator' => $work['artist'] ? [ '@type' => 'Person', 'name' => $work['artist'] ] : null,
            'identifier' => $work['series'] && $work['number'] ? $work['series'] . ' #' . $work['number'] : null,
        ] );
    }
    foreach ( $work['renditions'] as $variant ) {
        $image = $variant['image'];
        $data['image'][] = [
            '@type' => 'ImageObject', 'identifier' => $variant['print_code'],
            'name' => $variant['label'], 'url' => $work['url'] . '#' . $variant['slug'],
            'contentUrl' => $image['original'], 'caption' => $image['alt'],
            'thumbnailUrl' => $image['sizes'][960] ?? reset( $image['sizes'] ),
            'width' => $image['width'], 'height' => $image['height'],
            'digitalSourceType' => 'https://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia',
            'description' => $variant['model'] ? 'AI-generated with ' . $variant['model'] : 'AI-generated',
        ];
    }
    return $data;
}

// Jetpack replaces the WordPress sitemap on hosted sites. Its default
// page list omits both custom post types and collection archives.
add_filter( 'jetpack_sitemap_post_types', static function ( $types ) {
    if ( ! in_array( TYPE, $types, true ) ) {
        $types[] = TYPE;
    }
    return $types;
} );

add_filter( 'jetpack_page_sitemap_other_urls', static function ( $urls ) {
    $collections = array_unique( array_column( catalog(), 'collection_url' ) );
    foreach ( $collections as $url ) {
        if ( is_string( $url ) && ! in_array( $url, $urls, true ) ) {
            $urls[] = $url;
        }
    }
    return $urls;
} );

// Gallery pages without a singular post do not get a canonical from core.
add_action( 'wp_head', static function () {
    if ( is_singular() || is_paged() || is_feed() || is_404() ) {
        return;
    }
    if ( is_front_page() || is_tax( COLLECTION ) ) {
        $url = is_front_page() ? home_url( '/' ) : get_term_link( get_queried_object() );
        if ( ! is_wp_error( $url ) ) {
            printf( '<link rel="canonical" href="%s" />' . "\n", esc_url( $url ) );
        }
    }
} );

// This gallery has no author template. Keep the empty archive out of search.
add_filter( 'wp_sitemaps_add_provider', static function ( $provider, $name ) {
    return 'users' === $name ? false : $provider;
}, 10, 2 );
add_filter( 'wp_robots', static function ( $robots ) {
    if ( is_author() ) {
        $robots['noindex'] = true;
    }
    return $robots;
} );

// Supply a web-size image to social crawlers instead of the 5K download.
function share_tags() {
    if ( is_404() || is_feed() || is_preview() ) {
        return [];
    }
    if ( is_singular( TYPE ) ) {
        $id = get_queried_object_id();
        if ( 'publish' !== get_post_status( $id ) || get_post_field( 'post_password', $id ) ) {
            return [];
        }
        $term = artwork_collection( get_post( $id ) );
        $work = $term ? ( catalog( $term->term_id )[ $id ] ?? null ) : null;
        if ( ! $work ) {
            return [];
        }
        $image = $work['renditions'][0]['image'];
        $description = $work['description'];
        $title = $work['title'] . ' · Planar Gallery';
        $url = $work['url'];
    } elseif ( is_tax( COLLECTION ) || is_page( 'collections' ) || is_front_page() ) {
        $items = is_front_page() ? featured_works() : catalog( is_tax( COLLECTION ) ? get_queried_object_id() : 0 );
        if ( ! $items ) {
            return [];
        }
        $first = reset( $items );
        $image = $first['image'] ?? $first['renditions'][0]['image'];
        $title = is_front_page() ? 'Planar Gallery' : ( is_tax( COLLECTION ) ? $first['collection'] : 'Collections' ) . ' · Planar Gallery';
        $url = is_front_page() ? home_url( '/' ) : ( is_tax( COLLECTION ) ? $first['collection_url'] : get_permalink() );
        $description = 'Explore the planes of Magic: The Gathering through AI-generated landscape studies. Compare each print with its inspiration and download free 5K artwork.';
        if ( is_tax( COLLECTION ) ) {
            $description = wp_strip_all_tags( get_queried_object()->description )
                ?: 'Explore ' . $first['collection'] . ' through AI-generated landscape studies, with free downloads and credits for the original illustrations.';
        }
    } else {
        return [];
    }
    $sizes = $image['sizes'];
    $width = isset( $sizes[1600] ) ? 1600 : array_key_last( $sizes );
    if ( ! $width ) {
        return [];
    }
    return [
        'og:title' => $title, 'og:url' => $url, 'og:description' => $description,
        'og:image' => $sizes[ $width ], 'og:image:width' => $width,
        'og:image:height' => round( $width * $image['height'] / $image['width'] ),
        'og:image:alt' => $image['alt'],
        'twitter:card' => 'summary_large_image', 'twitter:image' => $sizes[ $width ],
        'twitter:image:alt' => $image['alt'],
    ];
}

add_filter( 'jetpack_open_graph_tags', function ( $tags ) {
    $gallery = share_tags();
    if ( $gallery ) {
        unset( $tags['og:image:secure_url'], $tags['og:image:type'] );
    }
    return $gallery + $tags;
}, 99 );

add_action( 'wp_head', function () {
    // Jetpack manages descriptions and social markup on WordPress.com.
    if ( defined( 'JETPACK__VERSION' ) ) {
        return;
    }
    $tags = share_tags();
    if ( $tags ) {
        echo '<meta name="description" content="' . esc_attr( $tags['og:description'] ) . '">' . "\n";
        foreach ( $tags as $name => $value ) {
            $attribute = str_starts_with( $name, 'og:' ) ? 'property' : 'name';
            printf( "<meta %s=\"%s\" content=\"%s\">\n", $attribute, esc_attr( $name ), esc_attr( $value ) );
        }
    }
} );
