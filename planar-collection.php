<?php
/**
 * Plugin Name: Planar Collection
 * Description: Artwork records and a server-rendered gallery block.
 * Version: 0.17.0
 * Requires at least: 6.6
 * Requires PHP: 8.1
 */
namespace PlanarGallery;

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/discovery.php';
require_once __DIR__ . '/abilities.php';

const TYPE = 'planar_artwork';
const COLLECTION = 'planar_collection';
const PLANE = 'planar_plane';
const FIELDS = [
    'print_number' => 'integer',
    'featured_order' => 'integer', 'featured_rendition' => 'string',
    'landscape' => 'integer', 'paladin' => 'integer', 'card' => 'integer',
    'card_name' => 'string', 'series' => 'string', 'year' => 'integer',
    'number' => 'string', 'artist' => 'string', 'mana' => 'string',
    'model' => 'string', 'inspiration' => 'string',
    'type' => 'string', 'link' => 'string', 'traveler' => 'string',
];

function register_collection() {
    register_taxonomy( COLLECTION, TYPE, [
        'label' => 'Collections', 'labels' => [ 'singular_name' => 'Collection' ],
        'public' => true, 'show_in_rest' => true, 'rest_base' => 'collections',
        'rewrite' => [ 'slug' => 'collections', 'with_front' => false ],
    ] );
    // Planes organize prints across collections without adding public archives.
    register_taxonomy( PLANE, TYPE, [
        'label' => 'Planes', 'labels' => [ 'singular_name' => 'Plane' ],
        'public' => false, 'show_ui' => true, 'show_admin_column' => true,
        'show_in_rest' => true, 'rest_base' => 'planes',
        'rewrite' => false, 'query_var' => false,
    ] );
    register_post_type( TYPE, [
        'label'        => 'Artworks',
        'labels'       => [ 'singular_name' => 'Artwork' ],
        'menu_icon'    => 'dashicons-art',
        'public'       => true,
        'rewrite'      => [ 'slug' => 'art/%planar_collection%', 'with_front' => false ],
        'show_in_rest' => true,
        'rest_base'    => 'artworks',
        'supports'     => [ 'title', 'editor', 'excerpt', 'custom-fields', 'thumbnail', 'revisions', 'page-attributes' ],
    ] );
    foreach ( FIELDS as $name => $type ) {
        register_post_meta( TYPE, 'pg_' . $name, [
            'single' => true, 'type' => $type, 'show_in_rest' => true,
            'revisions_enabled' => true,
            'sanitize_callback' => 'integer' === $type ? 'absint' : ( 'link' === $name ? __NAMESPACE__ . '\\clean_link' : 'sanitize_text_field' ),
        ] );
    }
    register_post_meta( TYPE, 'pg_featured_focus', [
        'type' => 'integer', 'single' => true, 'default' => 50, 'revisions_enabled' => true,
        'show_in_rest' => [ 'schema' => [ 'minimum' => 0, 'maximum' => 100 ] ],
        'sanitize_callback' => static function ( $value ) {
            return min( 100, max( 0, (int) $value ) );
        },
    ] );
    // -1 follows the shared focal point. Zero is a valid left-edge crop.
    register_post_meta( TYPE, 'pg_directory_focus', [
        'type' => 'integer', 'single' => true, 'default' => -1, 'revisions_enabled' => true,
        'show_in_rest' => [ 'schema' => [ 'minimum' => -1, 'maximum' => 100 ] ],
        'sanitize_callback' => static function ( $value ) {
            return min( 100, max( -1, (int) $value ) );
        },
    ] );
    register_post_meta( TYPE, 'pg_renditions', [
        'type' => 'array', 'single' => true, 'revisions_enabled' => true,
        'show_in_rest' => [ 'schema' => [
            'type' => 'array',
            'items' => [
                'type' => 'object', 'required' => [ 'slug', 'label', 'media' ],
                'properties' => [
                    'slug'  => [ 'type' => 'string', 'pattern' => '^[a-z0-9-]+$' ],
                    'label' => [ 'type' => 'string', 'minLength' => 1 ],
                    'media' => [ 'type' => 'integer', 'minimum' => 1 ],
                    'panel' => [ 'type' => 'integer', 'minimum' => 1 ],
                    'model' => [ 'type' => 'string' ],
                ],
                'additionalProperties' => false,
            ],
        ] ],
    ] );
    register_block_type( __DIR__ . '/gallery', [ 'render_callback' => __NAMESPACE__ . '\\render_gallery' ] );
}
function clean_link( $url ) {
    return 'https' === wp_parse_url( $url, PHP_URL_SCHEME ) ? esc_url_raw( $url, [ 'https' ] ) : '';
}
add_action( 'init', __NAMESPACE__ . '\\register_collection' );
add_action( 'enqueue_block_editor_assets', static function () {
    $screen = get_current_screen();
    if ( ! $screen || 'post' !== $screen->base || TYPE !== $screen->post_type ) {
        return;
    }
    wp_enqueue_script(
        'planar-artwork-focus', plugins_url( 'artwork-focus.js', __FILE__ ),
        [ 'wp-components', 'wp-core-data', 'wp-data', 'wp-editor', 'wp-element', 'wp-plugins' ], '0.16.0', true
    );
    wp_enqueue_style( 'planar-artwork-focus', plugins_url( 'artwork-focus.css', __FILE__ ), [], '0.16.0' );
} );

register_activation_hook( __FILE__, function () {
    register_collection();
    flush_rewrite_rules( false );
} );

// A collection's slug stays independent of its display name and plane.
function artwork_collection( $post ) {
    $terms = get_the_terms( $post, COLLECTION );
    return is_array( $terms ) ? reset( $terms ) : null;
}

add_filter( 'post_type_link', function ( $url, $post ) {
    if ( TYPE !== $post->post_type || ! str_contains( $url, '%planar_collection%' ) ) {
        return $url;
    }
    $term = artwork_collection( $post );
    return $term ? str_replace( '%planar_collection%', $term->slug, $url ) : add_query_arg( [ 'post_type' => TYPE, 'p' => $post->ID ], home_url( '/' ) );
}, 10, 2 );

// Keep bookmarks to the first collection and its original card-name paths.
add_action( 'template_redirect', function () {
    global $wp;
    $target = null;
    if ( 'collection' === $wp->request ) {
        $target = get_term_link( 'odyssey', COLLECTION );
    } elseif ( preg_match( '~^art/([^/]+)$~', $wp->request, $match ) ) {
        $ids = get_posts( [
            'post_type' => TYPE, 'post_status' => 'publish', 'fields' => 'ids', 'numberposts' => 1,
            'meta_key' => '_pg_legacy_slug', 'meta_value' => $match[1],
        ] );
        if ( $ids ) {
            $target = get_permalink( $ids[0] );
        }
    }
    if ( is_string( $target ) && $target ) {
        wp_safe_redirect( $target, 301 );
        exit;
    }
}, 1 );

// WordPress can ignore taxonomy constraints for a single post. Never resolve a
// print under another collection, even when its title matches.
add_filter( 'pre_handle_404', function ( $handled, $query ) {
    if ( $query->is_singular( TYPE ) && $query->get( COLLECTION ) ) {
        $term = $query->post ? artwork_collection( $query->post ) : null;
        if ( ! $term || $query->get( COLLECTION ) !== $term->slug ) {
            $query->set_404();
            status_header( 404 );
            nocache_headers();
            add_filter( 'do_redirect_guess_404_permalink', '__return_false' );
            return true;
        }
    }
    return $handled;
}, 10, 2 );

function gallery_image( $id, $draft_id = 0 ) {
    if ( ! $id || ! wp_attachment_is_image( $id ) ) {
        return null;
    }
    // An attached image can inherit the status of its parent draft.
    $status = get_post_status( $id );
    if ( ! in_array( $status, [ 'publish', 'inherit' ], true )
        && ! ( $draft_id && 'draft' === $status && $draft_id === wp_get_post_parent_id( $id )
            && 'inherit' === get_post_field( 'post_status', $id ) ) ) {
        return null;
    }
    $meta = wp_get_attachment_metadata( $id );
    $url  = wp_get_original_image_url( $id );
    if ( empty( $meta['width'] ) || empty( $meta['height'] ) || ! $url ) {
        return null;
    }
    $sizes = [];
    foreach ( $meta['sizes'] ?? [] as $key => $size ) {
        if ( $size['width'] < 300 || empty( $size['height'] ) || abs( $size['width'] / $size['height'] - $meta['width'] / $meta['height'] ) > .01 ) {
            continue;
        }
        $sizes[ $size['width'] ] = wp_get_attachment_image_url( $id, $key );
    }
    if ( ! $sizes || $meta['width'] < 5120 ) {
        $sizes[ $meta['width'] ] = wp_get_attachment_image_url( $id, 'full' );
    }
    ksort( $sizes );
    return [
        'width'    => (int) $meta['width'],
        'height'   => (int) $meta['height'],
        'sizes'    => $sizes,
        'original' => $url,
        'alt'      => get_post_meta( $id, '_wp_attachment_image_alt', true ),
    ];
}

// Reserve each suffix by slug, even if the rendition is later removed or reordered.
function rendition_letters( $post_id, $variants ) {
    $letters = get_post_meta( $post_id, '_pg_rendition_letters', true ) ?: [];
    foreach ( $variants as $variant ) {
        $slug = sanitize_key( $variant['slug'] ?? '' );
        if ( ! $slug || isset( $letters[ $slug ] ) ) {
            continue;
        }
        $suffix = '';
        for ( $n = count( $letters ) + 1; $n > 0; $n = intdiv( $n - 1, 26 ) ) {
            $suffix = chr( 97 + ( $n - 1 ) % 26 ) . $suffix;
        }
        $letters[ $slug ] = $suffix;
    }
    return $letters;
}

function save_rendition_letters( $meta_id, $post_id, $key, $value ) {
    if ( 'pg_renditions' === $key && is_array( $value ) && TYPE === get_post_type( $post_id ) ) {
        update_post_meta( $post_id, '_pg_rendition_letters', rendition_letters( $post_id, $value ) );
    }
}
add_action( 'added_post_meta', __NAMESPACE__ . '\save_rendition_letters', 10, 4 );
add_action( 'updated_post_meta', __NAMESPACE__ . '\save_rendition_letters', 10, 4 );

// Only front-end gallery screens can opt into drafts. Discovery, feeds,
// featured prints and programmatic callers retain the published catalog.
function admin_preview() {
    return ! is_admin() && ! wp_is_serving_rest_request() && ! is_feed() && ! is_embed()
        && ( is_tax( COLLECTION ) || is_singular( TYPE ) || is_page( 'collections' ) )
        && current_user_can( 'manage_options' );
}

add_action( 'template_redirect', static function () {
    if ( admin_preview() ) {
        nocache_headers();
        add_filter( 'wp_robots', 'wp_robots_no_robots' );
    }
}, 0 );

function catalog( $term_id = 0, $featured = false, $preview = false ) {
    $preview = $preview && ! $featured && admin_preview();
    $args = [
        'post_type' => TYPE, 'post_status' => $preview ? [ 'publish', 'draft' ] : 'publish', 'has_password' => false,
        'posts_per_page' => -1, 'orderby' => [ 'menu_order' => 'ASC', 'ID' => 'ASC' ],
    ];
    if ( $term_id ) {
        $args['tax_query'] = [ [ 'taxonomy' => COLLECTION, 'terms' => [ $term_id ] ] ];
    }
    if ( $featured ) {
        $args['meta_key'] = 'pg_featured_order';
        $args['meta_value'] = 0;
        $args['meta_compare'] = '>';
        $args['meta_type'] = 'NUMERIC';
        $args['orderby'] = [ 'meta_value_num' => 'ASC', 'ID' => 'ASC' ];
    }
    $works = [];
    foreach ( get_posts( $args ) as $post ) {
        $draft = 'draft' === $post->post_status;
        if ( $draft && ( ! $preview || ! current_user_can( 'edit_post', $post->ID ) ) ) {
            continue;
        }
        $term = artwork_collection( $post );
        if ( ! $term || ( $term_id && $term->term_id !== $term_id ) ) {
            continue;
        }
        $draft_id = $draft ? $post->ID : 0;
        $planes = get_the_terms( $post, PLANE );
        $entry = [
            'collection' => $term->name, 'collection_url' => get_term_link( $term ),
            'plane' => is_array( $planes ) ? implode( ', ', wp_list_pluck( $planes, 'name' ) ) : '',
            'url' => get_permalink( $post ), 'title' => $post->post_title,
            'description' => wp_strip_all_tags( $post->post_excerpt ),
        ];
        if ( $draft ) {
            $entry['draft'] = true;
            $entry['url'] = get_preview_post_link( $post );
        }
        foreach ( FIELDS as $name => $type ) {
            $value = get_post_meta( $post->ID, 'pg_' . $name, true );
            $entry[ $name ] = 'card' === $name ? gallery_image( (int) $value, $draft_id ) : $value;
        }
        $entry['credit'] = implode( ' by ', array_filter( [ $entry['card_name'], $entry['artist'] ] ) );
        $renditions = get_post_meta( $post->ID, 'pg_renditions', true );
        if ( ! is_array( $renditions ) || ! $renditions ) {
            $renditions = [
                [ 'slug' => 'landscape', 'label' => 'Landscape', 'media' => $entry['landscape'] ],
                [ 'slug' => 'paladin', 'label' => 'Paladin', 'media' => $entry['paladin'] ],
            ];
        }
        $number = $entry['print_number'] ? sprintf( '%02d', $entry['print_number'] ) : '';
        $entry['print_code'] = $number;
        $focus = get_post_meta( $post->ID, 'pg_featured_focus', true );
        $entry['focus'] = is_numeric( $focus ) ? min( 100, max( 0, (int) $focus ) ) : 50;
        unset( $entry['landscape'], $entry['paladin'] );
        $entry['renditions'] = [];
        foreach ( $renditions as $variant ) {
            if ( empty( $variant['slug'] ) || empty( $variant['label'] ) || empty( $variant['media'] ) ) {
                continue;
            }
            $slug = sanitize_key( $variant['slug'] );
            $image = gallery_image( absint( $variant['media'] ), $draft_id );
            if ( ! $slug || ! $image || in_array( $slug, array_column( $entry['renditions'], 'slug' ), true ) ) {
                continue;
            }
            // Keep the original dimensions, download and zoom source. Use the
            // same pre-sized copy everywhere a rendition needs a web image.
            if ( ! empty( $variant['panel'] ) ) {
                $web_image = gallery_image( absint( $variant['panel'] ), $draft_id );
                if ( $web_image && abs( $web_image['width'] / $web_image['height'] - $image['width'] / $image['height'] ) < .01 ) {
                    $image['sizes'] = [ $web_image['width'] => $web_image['original'] ];
                }
            }
            $entry['renditions'][] = [
                'slug' => $slug, 'label' => sanitize_text_field( $variant['label'] ),
                'model' => sanitize_text_field( $variant['model'] ?? '' ) ?: $entry['model'],
                'image' => $image,
            ];
        }
        if ( $entry['renditions'] ) {
            $letters = rendition_letters( $post->ID, $entry['renditions'] );
            $lettered = $number && count( $entry['renditions'] ) > 1;
            foreach ( $entry['renditions'] as $i => $variant ) {
                $code = $number . ( $lettered ? strtoupper( $letters[ $variant['slug'] ] ) : '' );
                $entry['renditions'][ $i ]['print_code'] = $code;
                $entry['renditions'][ $i ]['print_label'] = $code ? 'Print ' . $code : '';
            }
            $works[ $post->ID ] = $entry;
        }
    }
    return $works;
}

// The homepage and collection directory share the editor's chosen edition.
function featured_rendition_index( $item ) {
    $index = array_search( $item['featured_rendition'], array_column( $item['renditions'], 'slug' ), true );
    return false === $index ? 0 : $index;
}

function featured_works() {
    $works = catalog( 0, true );
    if ( ! $works ) {
        $works = array_slice( catalog(), 0, 1, true );
    }
    // Send just the chosen preview and links to the homepage.
    foreach ( $works as $id => $item ) {
        $variants = $item['renditions'];
        $selected = featured_rendition_index( $item );
        $variant = $variants[ $selected ];
        $works[ $id ] = [
            'title' => $item['title'],
            'focus' => $item['focus'],
            'url' => $item['url'] . ( $selected ? '#' . $variant['slug'] : '' ),
            'collection' => $item['collection'], 'collection_url' => $item['collection_url'],
            'image' => [
                'width' => $variant['image']['width'], 'height' => $variant['image']['height'],
                'original' => $variant['image']['original'],
                'sizes' => $variant['image']['sizes'], 'alt' => $variant['image']['alt'] ?: $item['description'],
            ],
        ];
    }
    return $works;
}

function render_gallery( $attributes ) {
    $featured = 'featured' === ( $attributes['view'] ?? 'viewer' );
    $directory = 'collections' === ( $attributes['view'] ?? 'viewer' );
    $collection = is_tax( COLLECTION );
    $term = $collection ? get_queried_object() : ( is_singular( TYPE ) ? artwork_collection( get_queried_object_id() ) : null );
    $works = $featured ? featured_works() : catalog( $term ? $term->term_id : 0, false, $directory || $term );
    if ( ! $works ) {
        return '<main><p>No artworks are on view.</p></main>';
    }
    $id = is_singular( TYPE ) ? get_queried_object_id() : array_key_first( $works );
    if ( ! isset( $works[ $id ] ) ) {
        return '<main><p>This artwork is unavailable.</p></main>';
    }
    if ( ! $featured && ! $directory && ! $term ) {
        $current = $works[ $id ]['collection_url'];
        $works = array_filter( $works, static fn ( $item ) => $item['collection_url'] === $current );
    }
    $initial = array_search( $id, array_keys( $works ), true );
    $has_drafts = (bool) array_column( $works, 'draft' );
    // Keep print dates and structured data in sync on Previous, Next or browser Back.
    if ( ! $featured && ! $directory && ! $collection ) {
        foreach ( $works as $key => $entry ) {
            $works[ $key ]['published'] = empty( $entry['draft'] ) ? get_the_date( '', $key ) : '';
            $works[ $key ]['published_iso'] = empty( $entry['draft'] ) ? get_the_date( 'Y-m-d', $key ) : '';
            if ( ! $has_drafts && $key !== $id ) {
                $works[ $key ]['schema'] = artwork_schema( $entry );
            }
        }
    }
    $work = $works[ $id ];
    $picture = $featured ? $work['image'] : $work['renditions'][0]['image'];
    $srcset = [];
    foreach ( $picture['sizes'] as $width => $url ) {
        $srcset[] = $url . ' ' . $width . 'w';
    }
    ob_start();
    include __DIR__ . '/gallery/template.php';
    return ob_get_clean();
}
