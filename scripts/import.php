<?php
// Run only via WP-CLI eval-file in the local Studio site. Adds missing records.
defined( 'WP_CLI' ) && WP_CLI || exit;
if ( ! post_type_exists( 'planar_artwork' ) || ! taxonomy_exists( 'planar_plane' ) ) {
    WP_CLI::error( 'Activate Planar Collection first.' );
}
$data = json_decode( file_get_contents( ABSPATH . $args[0] ), true, 512, JSON_THROW_ON_ERROR );
$uploads = wp_get_upload_dir();
$dir = $uploads['basedir'] . '/planar/';
$attach = static function ( $filename, $title, $alt, $sizes ) use ( $dir, $uploads ) {
    $slug = sanitize_title( pathinfo( $filename, PATHINFO_FILENAME ) );
    $existing = get_page_by_path( $slug, OBJECT, 'attachment' );
    if ( $existing ) {
        return $existing->ID;
    }
    $path = $dir . $filename;
    [ $width, $height ] = getimagesize( $path );
    $meta = [
        'width' => $width, 'height' => $height, 'file' => 'planar/' . $filename,
        'filesize' => filesize( $path ), 'sizes' => [],
    ];
    foreach ( $sizes as $size ) {
        $preview = $slug . '-' . $size . '.webp';
        if ( ! is_file( $dir . $preview ) ) {
            WP_CLI::error( 'Missing preview ' . $preview );
        }
        $meta['sizes'][ 'pg-' . $size ] = [
            'file' => $preview, 'width' => $size, 'height' => (int) ( $size * 9 / 16 ),
            'mime-type' => 'image/webp', 'filesize' => filesize( $dir . $preview ),
        ];
    }
    $id = wp_insert_attachment( [
        'post_name' => $slug, 'post_title' => $title, 'post_status' => 'inherit',
        'guid' => $uploads['baseurl'] . '/planar/' . $filename,
        'post_mime_type' => wp_check_filetype( $filename )['type'],
    ], $path, 0, true );
    if ( is_wp_error( $id ) ) {
        WP_CLI::error( $id->get_error_message() );
    }
    wp_update_attachment_metadata( $id, $meta );
    update_post_meta( $id, '_wp_attachment_image_alt', $alt );
    return $id;
};
if ( ! get_page_by_path( 'collections' ) ) {
    $old = get_page_by_path( 'collection' );
    $fields = [ 'post_title' => 'Collections', 'post_name' => 'collections' ];
    $page = $old ? wp_update_post( [ 'ID' => $old->ID ] + $fields, true )
        : wp_insert_post( $fields + [ 'post_type' => 'page', 'post_status' => 'publish' ], true );
    if ( is_wp_error( $page ) ) {
        WP_CLI::error( $page->get_error_message() );
    }
}
$term = term_exists( 'odyssey', 'planar_collection' ) ?: wp_insert_term( 'Odyssey', 'planar_collection', [ 'slug' => 'odyssey' ] );
if ( is_wp_error( $term ) ) {
    WP_CLI::error( $term->get_error_message() );
}
$focal_points = [ 'plains' => 24, 'island' => 40, 'swamp' => 62, 'mountain' => 28, 'forest' => 29 ];
$directory_points = [ 'plains' => 22, 'island' => 79, 'swamp' => 68, 'mountain' => 22, 'forest' => 35 ];
foreach ( $data['entries'] as $order => $work ) {
    $slug = sanitize_title( $work['printTitle'] );
    $imported = get_posts( [
        'post_type' => 'planar_artwork', 'post_status' => 'any', 'numberposts' => 1,
        'meta_key' => '_pg_legacy_slug', 'meta_value' => $work['id'],
    ] );
    $existing = $imported[0] ?? get_page_by_path( $work['id'], OBJECT, 'planar_artwork' );
    if ( ! $imported && get_page_by_path( $slug, OBJECT, 'planar_artwork' ) ) {
        WP_CLI::error( 'Print slug already in use: ' . $slug );
    }
    if ( $existing ) {
        if ( $existing->post_title === $work['title'] && ! get_post_meta( $existing->ID, 'pg_card_name', true ) ) {
            wp_update_post( [ 'ID' => $existing->ID, 'post_title' => $work['printTitle'], 'meta_input' => [ 'pg_card_name' => $work['title'] ] ] );
        }
        $post = $existing->ID;
        if ( $existing->post_name === $work['id'] ) {
            $updated = wp_update_post( [ 'ID' => $post, 'post_name' => $slug ], true );
            if ( is_wp_error( $updated ) ) {
                WP_CLI::error( $updated->get_error_message() );
            }
        }
    } else {
        $meta = [ 'pg_card_name' => $work['title'] ];
        foreach ( [ 'year', 'series', 'artist', 'mana', 'number', 'link', 'type', 'traveler' ] as $field ) {
            $meta['pg_' . $field] = $work[ $field ] ?? '';
        }
        foreach ( [ 'landscape', 'paladin' ] as $version ) {
            if ( ! empty( $work[ $version ] ) ) {
                $meta['pg_' . $version] = $attach( $work[ $version ] . '.png', $work['title'] . ' — ' . ucfirst( $version ),
                    $work['alt'] . ( 'paladin' === $version ? ' ' . $work['traveler'] : '' ), $data['sizes'] );
            }
        }
        $meta['pg_card'] = $attach( $work['card'], $work['title'] . ' — Card', $work['title'] . ' by ' . $work['artist'], [] );
        $post = wp_insert_post( [
            'post_type' => 'planar_artwork', 'post_status' => 'publish',
            'post_title' => $work['printTitle'], 'post_excerpt' => $work['description'],
            'post_name' => $slug, 'menu_order' => $order, 'meta_input' => $meta,
        ], true );
        if ( is_wp_error( $post ) ) {
            WP_CLI::error( $post->get_error_message() );
        }
        set_post_thumbnail( $post, $meta['pg_landscape'] );
        $assigned = wp_set_object_terms( $post, [ 'Dominaria' ], 'planar_plane' );
        if ( is_wp_error( $assigned ) ) {
            WP_CLI::error( $assigned->get_error_message() );
        }
        WP_CLI::log( 'Imported local artwork ' . $post );
    }
    $landscape = (int) get_post_meta( $post, 'pg_landscape', true );
    $paladin = (int) get_post_meta( $post, 'pg_paladin', true );
    $images = [ [ 'slug' => 'landscape', 'label' => 'Landscape', 'media' => $landscape ] ];
    if ( $paladin ) {
        $images[] = [ 'slug' => 'paladin', 'label' => 'Paladin', 'media' => $paladin ];
    }
    if ( ! has_term( '', 'planar_collection', $post ) ) {
        $assigned = wp_set_object_terms( $post, [ (int) $term['term_id'] ], 'planar_collection' );
        if ( is_wp_error( $assigned ) ) {
            WP_CLI::error( $assigned->get_error_message() );
        }
    }
    add_post_meta( $post, '_pg_legacy_slug', $work['id'], true );
    add_post_meta( $post, 'pg_print_number', $order + 1, true );
    add_post_meta( $post, 'pg_featured_order', $order + 1, true );
    add_post_meta( $post, 'pg_featured_rendition', $paladin ? 'paladin' : 'landscape', true );
    add_post_meta( $post, 'pg_featured_focus', $focal_points[ $work['id'] ] ?? 50, true );
    add_post_meta( $post, 'pg_directory_focus', $directory_points[ $work['id'] ] ?? -1, true );
    add_post_meta( $post, 'pg_renditions', $images, true );
    add_post_meta( $post, 'pg_model', 'GPT 6.3 Astra High', true );
    add_post_meta( $post, 'pg_inspiration', $work['inspiration'], true );
    WP_CLI::log( 'Cataloged ' . $work['printTitle'] );
}
